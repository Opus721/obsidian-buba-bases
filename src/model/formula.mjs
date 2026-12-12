// Document expressions are parsed as data. The same evaluator runs in Obsidian and the local CLI.
const precedences=new Map([['||',1],['&&',2],['==',3],['!=',3],['>',4],['>=',4],['<',4],['<=',4],['+',5],['-',5],['*',6],['/',6],['%',6]]);
const globalCalls=new Map([['if',[2,3]],['number',[1,1]],['min',[1,64]],['max',[1,64]],['list',[1,1]]]);
const methods=new Map([['round',[0,1]],['toFixed',[1,1]],['abs',[0,0]],['ceil',[0,0]],['floor',[0,0]],['lower',[0,0]],['upper',[0,0]],['trim',[0,0]],['contains',[1,1]],['startsWith',[1,1]],['endsWith',[1,1]],['isEmpty',[0,0]],['isTruthy',[0,0]],['toString',[0,0]],['join',[1,1]]]);
const cached=new Map();
const arithmeticOperators=new Set(['+','-','*','/','%']);
const numberRequired='Требуется конечное число';
export const EMPTY_NUMBER=Symbol('Empty numeric dependency');
export const formulaValueOrNull=value=>value===EMPTY_NUMBER?null:value;
const number=value=>{if(typeof value!=='number'||!Number.isFinite(value))throw Error(numberRequired);return value;};
const string=value=>{if(typeof value!=='string')throw Error('Требуется строка');return value;};
function stringResult(value){
  if(value.length>100000)throw Error('Результат формулы слишком длинный');
  return value;
}
function tokens(source){
  if(typeof source!=='string'||!source.trim()||source.length>4096)throw Error('Выражение должно содержать от 1 до 4096 символов');
  const result=[];
  const lexer=/\s+|(?:\d+(?:\.\d+)?)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{N}_]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|&&|\|\||==|!=|>=|<=|[()\[\].,+*/%<>!-]/uy;
  let pos=0;
  while(pos<source.length){
    lexer.lastIndex=pos;
    const match=lexer.exec(source);
    if(!match)throw Error('Неизвестный символ в позиции '+(pos+1));
    pos=lexer.lastIndex;
    const word=match[0];
    if(!word.trim())continue;
    if(result.length>=512)throw Error('Выражение формулы слишком сложное');
    if(/^["']/.test(word)){
      const value=word.slice(1,-1).replace(/\\(.)/gu,(_,escaped)=>{
        const codes=new Map([['n','\n'],['r','\r'],['t','\t'],['"','"'],["'","'"],['\\','\\']]);
        if(!codes.has(escaped))throw Error('Неизвестная escape-последовательность');
        return codes.get(escaped);
      });
      result.push({type:'value',value});
    }else if(/^\d/.test(word))result.push({type:'value',value:number(Number(word))});
    else if(/^[\p{L}_]/u.test(word))result.push({type:'name',value:word});
    else result.push({type:'op',value:word});
  }
  return result;
}
function checkCall(table,name,args){
  const bounds=table.get(name);
  if(!bounds)throw Error('Неподдерживаемая функция: '+name);
  if(args.length<bounds[0]||args.length>bounds[1])throw Error('Неверное число аргументов: '+name);
}
export function compileFormula(source){
  if(cached.has(source))return cached.get(source);
  const stream=tokens(source),references=[];
  let pos=0;
  const peek=()=>stream[pos];
  const at=op=>peek()?.type==='op'&&peek().value===op;
  const take=op=>{if(!at(op))throw Error('Ожидается '+op);pos++;};
  const name=()=>{if(peek()?.type!=='name')throw Error('Ожидается имя');return stream[pos++].value;};
  function args(depth){
    const values=[];
    take('(');
    if(!at(')')){
      do{
        values.push(expression(0,depth+1));
        if(!at(','))break;
        pos++;
      }while(true);
    }
    take(')');
    return values;
  }
  function expression(min,depth){
    if(depth>40)throw Error('Слишком глубокая формула');
    let node;
    const token=peek();
    if(at('(')){
      pos++;node=expression(0,depth+1);take(')');
    }else if(at('!')||at('-')||at('+')){
      pos++;node={type:'unary',op:token.value,child:expression(7,depth+1)};
    }else if(token?.type==='value'){
      pos++;node={type:'literal',value:token.value};
    }else{
      const id=name();
      if(['true','false','null'].includes(id))node={type:'literal',value:id==='null'?null:id==='true'};
      else if(at('(')){
        const values=args(depth);checkCall(globalCalls,id,values);
        node={type:'call',name:id,args:values};
      }else{
        let space='note',key=id;
        if(['note','file','formula'].includes(id)&&(at('.')||at('['))){
          space=id;
          if(at('.')){pos++;key=name();}
          else{
            pos++;
            const item=stream[pos++];
            if(item?.type!=='value'||typeof item.value!=='string')throw Error('Имя свойства должно быть строкой');
            key=item.value;take(']');
          }
        }
        references.push({space,key});node={type:'reference',space,key};
      }
    }
    while(at('.')){
      pos++;const method=name();
      if(method==='length'&&!at('('))node={type:'length',child:node};
      else{
        const values=args(depth);checkCall(methods,method,values);
        node={type:'method',name:method,child:node,args:values};
      }
    }
    while(peek()?.type==='op'&&precedences.has(peek().value)&&precedences.get(peek().value)>=min){
      const op=stream[pos++].value;
      node={type:'binary',op,left:node,right:expression(precedences.get(op)+1,depth+1)};
    }
    return node;
  }
  const tree=expression(0,0);
  if(pos!==stream.length)throw Error('Лишние символы после выражения');
  const compiled={tree,references};
  if(cached.size>=256)cached.delete(cached.keys().next().value);
  cached.set(source,compiled);
  return compiled;
}
function textValue(value){
  if(value===null)return 'null';
  if(typeof value==='string'||typeof value==='number'||typeof value==='boolean')return String(value);
  throw Error('Требуется простое значение');
}
function binary(op,a,b){
  if(a===EMPTY_NUMBER||b===EMPTY_NUMBER){
    const textAddition=op==='+'&&(typeof a==='string'||typeof b==='string');
    if(!textAddition&&arithmeticOperators.has(op)){
      // Validate the known side even when the other operand is empty.
      if(a!==EMPTY_NUMBER)number(a);
      if(b!==EMPTY_NUMBER)number(b);
      if((op==='/'||op==='%')&&b===0)throw Error(numberRequired);
      return EMPTY_NUMBER;
    }
    a=formulaValueOrNull(a);
    b=formulaValueOrNull(b);
  }
  switch(op){
    case '==':return a===b;
    case '!=':return a!==b;
    case '<':case '<=':case '>':case '>=':{
      if(typeof a!==typeof b||!['string','number'].includes(typeof a))throw Error('Несопоставимые значения');
      return op==='<'?a<b:op==='<='?a<=b:op==='>'?a>b:a>=b;
    }
    case '+':return typeof a==='string'||typeof b==='string'?stringResult(textValue(a)+textValue(b)):number(number(a)+number(b));
    case '-':return number(number(a)-number(b));
    case '*':return number(number(a)*number(b));
    case '/':return number(number(a)/number(b));
    case '%':return number(number(a)%number(b));
    default:throw Error('Неизвестный оператор');
  }
}
function method(name,value,args){
  const arg=args[0];
  switch(name){
    case 'abs':return Math.abs(number(value));
    case 'ceil':return Math.ceil(number(value));
    case 'floor':return Math.floor(number(value));
    case 'round':case 'toFixed':{
      const places=args.length?number(arg):0;
      if(!Number.isInteger(places)||places<0||places>20)throw Error('Точность должна быть от 0 до 20');
      const n=number(value);
      if(name==='toFixed')return n.toFixed(places);
      const scale=10**places;
      return number(Math.round(n*scale)/scale);
    }
    case 'upper':return stringResult(string(value).toUpperCase());
    case 'lower':return stringResult(string(value).toLowerCase());
    case 'trim':return string(value).trim();
    case 'startsWith':return string(value).startsWith(string(arg));
    case 'endsWith':return string(value).endsWith(string(arg));
    case 'contains':return Array.isArray(value)?value.includes(arg):string(value).includes(string(arg));
    case 'isEmpty':return value===null||value===''||(Array.isArray(value)&&!value.length);
    case 'isTruthy':return Boolean(value);
    case 'toString':return textValue(value);
    case 'join':{
      if(!Array.isArray(value))throw Error('Требуется список');
      const parts=value.map(textValue),sep=string(arg);
      if(parts.reduce((n,s)=>n+s.length,Math.max(0,parts.length-1)*sep.length)>100000)throw Error('Результат формулы слишком длинный');
      return parts.join(sep);
    }
  }
}
export function evaluateFormula(compiled,read){
  const evaluateValue=node=>formulaValueOrNull(evaluate(node));
  function evaluate(node){
    switch(node.type){
      case 'literal':return node.value;
      case 'reference':return read(node.space,node.key);
      case 'length':{
        const value=evaluate(node.child);
        if(typeof value!=='string'&&!Array.isArray(value))throw Error('Длина доступна для текста и списка');
        return value.length;
      }
      case 'unary':{
        const value=evaluate(node.child);
        if(node.op==='!')return !formulaValueOrNull(value);
        if(value===EMPTY_NUMBER)return EMPTY_NUMBER;
        return node.op==='-'?-number(value):number(value);
      }
      case 'binary':{
        const a=evaluate(node.left);
        if(node.op==='&&')return Boolean(formulaValueOrNull(a))&&Boolean(evaluateValue(node.right));
        if(node.op==='||')return Boolean(formulaValueOrNull(a))||Boolean(evaluateValue(node.right));
        return binary(node.op,a,evaluate(node.right));
      }
      case 'method':return method(node.name,evaluateValue(node.child),node.args.map(evaluateValue));
      case 'call':{
        if(node.name==='if')return evaluateValue(node.args[0])?evaluate(node.args[1]):node.args[2]?evaluate(node.args[2]):null;
        const args=node.args.map(evaluateValue);
        if(node.name==='list')return Array.isArray(args[0])?args[0]:[args[0]];
        if(node.name==='number'){
          const v=args[0];
          if(typeof v!=='boolean'&&typeof v!=='number'&&(typeof v!=='string'||!v.trim()))throw Error('Требуется число');
          return number(Number(v));
        }
        return node.name==='min'?Math.min(...args.map(number)):Math.max(...args.map(number));
      }
      default:throw Error('Неизвестный узел формулы');
    }
  }
  return evaluate(compiled.tree);
}
