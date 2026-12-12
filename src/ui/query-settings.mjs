import {FILTER_DEPTH,FILTER_MAX,filterOpsOf,needsValue,offers} from '../model/released-views.mjs';
import {summaryKind} from '../model/table-view.mjs';
import {writableFieldValue} from '../model/field-values.mjs';

const operations={is:'Равно',isNot:'Не равно',contains:'Содержит',notContains:'Не содержит',gt:'Больше',gte:'Не меньше',lt:'Меньше',lte:'Не больше',before:'Раньше',after:'Позже',onOrBefore:'До или в день',onOrAfter:'В день или позже',checked:'Отмечено',unchecked:'Без отметки',isEmpty:'Пусто',isNotEmpty:'Заполнено',inGroup:'В группе статуса',notInGroup:'Вне группы статуса',thisWeek:'На этой неделе',next7:'Ближайшие 7 дней',overdue:'Просрочено',between:'В диапазоне',relative:'Относительный период'};
const summaries={Count:'Количество',Filled:'Заполнено',Empty:'Пусто',Unique:'Уникальные',PercentFilled:'Доля заполненных',PercentEmpty:'Доля пустых',Sum:'Сумма',Average:'Среднее',Median:'Медиана',Min:'Минимум',Max:'Максимум',Range:'Размах',Earliest:'Самая ранняя',Latest:'Самая поздняя',Checked:'Отмечено',Unchecked:'Без отметки',PercentChecked:'Доля отмеченных',PercentUnchecked:'Доля без отметки'};
const groups={todo:'Открыто',progress:'В работе',done:'Готово'};
const dates=new Set(['date','created','edited']);
function countNodes(node){return 1+(node.kind==='group'?node.items.reduce((n,x)=>n+countNodes(x),0):0);}
function ruleOptions(field,op){
  if(op==='inGroup'||op==='notInGroup')return Object.entries(groups);
  if(field.type==='priority')return Object.entries({urgent:'Срочный',high:'Высокий',medium:'Средний',low:'Низкий'});
  if(Array.isArray(field.options))return field.options.map(o=>[o.name,o.name]);
  return [];
}
function defaultRule(field,op=filterOpsOf(field)[0]){
  const node={kind:'rule',prop:field.id,op};
  if(needsValue(op)){
    const options=ruleOptions(field,op);
    node.value=op==='relative'?'this:week':options.length?options[0][0]:field.type==='number'?0:'';
  }
  return node;
}
function checkRules(group,fields){
  for(const rule of group.items){
    if(rule.kind==='group'){checkRules(rule,fields);continue;}
    if(rule.kind==='raw'){
      if(typeof rule.data==='string'&&!rule.data.trim())throw Error('Введите исходное выражение фильтра');
      continue;
    }
    const f=fields.find(item=>item.id===rule.prop);
    if(!f||!filterOpsOf(f).includes(rule.op))throw Error('Недопустимое условие');
    if(!needsValue(rule.op))continue;
    const value=rule.value;
    if(rule.op!=='between'&&(value==null||value===''))throw Error('Введите значение условия «'+(f.label??f.id)+'»');
    if(f.type==='number'&&!Number.isFinite(typeof value==='string'&&value.trim()?Number(value):value))throw Error('Введите число');
    if(dates.has(f.type)){
      const date=v=>['today','tomorrow','yesterday'].includes(v)||writableFieldValue({type:'date'},v);
      if(rule.op==='between'){
        const [start,end]=String(value).split('/');
        if(!date(start)||!date(end))throw Error('Задайте обе даты диапазона');
      }else if(rule.op==='relative'){
        if(!/^(past|next|this):(day|week|month|year)$/.test(value))throw Error('Недопустимый период');
      }else if(!date(value))throw Error('Введите календарную дату');
    }
  }
}
export function drawQuerySettings({scope,table,view,updates}){
  const fields=table.fields,tree=structuredClone(updates.filterTree??view.filterTree??{kind:'group',conj:'and',items:[]});
  const sort=structuredClone(updates.sort??view.sort??[]),prefs=structuredClone(updates.groupPrefs??view.groupPrefs??{});
  const totals={...(updates.summaries??view.summaries)};
  const roots=[],doc=scope.ownerDocument;
  let disposed=false,refreshGroups;
  function elem(parent,tag,label,cls){
    const el=doc.createElement(tag);if(cls)el.className=cls;
    if(label)el.setAttribute('aria-label',label);
    parent.appendChild(el);return el;
  }
  function section(label){
    const root=elem(scope,'section',label);roots.push(root);
    elem(root,'h4').textContent=label;return elem(root,'div');
  }
  function button(parent,text,action,disabled=false){
    const b=elem(parent,'button',text);b.type='button';b.textContent=text;b.disabled=disabled;
    b.onclick=()=>{if(!disposed&&!b.disabled)action();};return b;
  }
  function select(parent,label,choices,value,change){
    const control=elem(parent,'select',label);
    for(const [v,name] of choices){const o=elem(control,'option');o.value=v;o.textContent=name;}
    control.value=value??'';control.onchange=()=>{if(!disposed)change(control.value);};return control;
  }
  function input(parent,label,value,change,type='text'){
    const control=elem(parent,type==='lines'?'textarea':'input',label);
    if(type!=='lines')control.type=type;
    control.value=value??'';control.placeholder=label;
    control.oninput=()=>{if(!disposed)change(control.value);};return control;
  }
  function toggle(parent,label,value,change){
    const wrap=elem(parent,'label');const box=elem(wrap,'input',label);box.type='checkbox';box.checked=!!value;
    elem(wrap,'span').textContent=label;box.onchange=()=>{if(!disposed)change(box.checked);};
  }
  const fieldChoices=fields.map(f=>[f.id,f.label??f.id]);
  const filters=section('Фильтры'),sortBox=section('Сортировка'),sumBox=section('Итоги'),groupBox=section('Порядок и видимость групп');
  const updateTree=()=>{updates.filterTree=tree.items.length?structuredClone(tree):null;};
  function setRuleValue(rule,value){rule.value=value;updateTree();}
  function drawValue(line,field,rule){
    if(!needsValue(rule.op))return;
    const options=ruleOptions(field,rule.op);
    if(options.length){
      if(rule.value!=null&&!options.some(([v])=>v===rule.value))options.push([String(rule.value),String(rule.value)]);
      select(line,'Значение',options,rule.value,v=>setRuleValue(rule,v));return;
    }
    if(rule.op==='relative'){
      const choices=[];
      for(const [d,dir] of Object.entries({past:'Предыдущий',next:'Следующий',this:'Текущий'})){
        for(const [u,unit] of Object.entries({day:'день',week:'недельный период',month:'месяц',year:'год'}))choices.push([d+':'+u,dir+' '+unit]);
      }
      select(line,'Период',choices,rule.value,v=>setRuleValue(rule,v));return;
    }
    if(rule.op==='between'){
      const range=String(rule.value??'').split('/');
      for(const [i,label] of ['Начало','Конец'].entries())input(line,label,range[i],v=>{range[i]=v;setRuleValue(rule,range.join('/'));},'date');
      return;
    }
    if(dates.has(field.type)){
      const special=['today','tomorrow','yesterday'];
      select(line,'Вид даты',[['fixed','Дата'],['today','Сегодня'],['tomorrow','Завтра'],['yesterday','Вчера']],special.includes(rule.value)?rule.value:'fixed',v=>{
        setRuleValue(rule,v==='fixed'?'':v);drawFilters();
      });
      if(!special.includes(rule.value))input(line,'Дата',rule.value,v=>setRuleValue(rule,v),'date');
      return;
    }
    input(line,'Значение',rule.value,v=>setRuleValue(rule,field.type==='number'&&v!==''?Number(v):v),field.type==='number'?'number':'text');
  }
  function drawGroup(parent,node,depth){
    const area=elem(parent,'div',null,'buba-filter-group');
    select(area,'Условия группы',Object.entries({and:'Все условия (И)',or:'Любое условие (ИЛИ)',not:'Ни одного (НЕ)'}),node.conj,v=>{node.conj=v;updateTree();});
    node.items.forEach((entry,index)=>{
      const line=elem(area,'div',null,'buba-filter-line');
      if(entry.kind==='group')drawGroup(line,entry,depth+1);
      else if(entry.kind==='raw'){
        const label=elem(line,'label');elem(label,'span').textContent='Исходное выражение';
        if(typeof entry.data==='string')input(label,'Исходное выражение',entry.data,value=>{entry.data=value;updateTree();},'lines');
        else elem(label,'pre').textContent=JSON.stringify(entry.data,null,2);
      }
      else{
        const field=fields.find(f=>f.id===entry.prop);
        if(field){
          select(line,'Поле условия',fieldChoices,field.id,id=>{node.items[index]=defaultRule(fields.find(f=>f.id===id));updateTree();drawFilters();});
          select(line,'Условие',filterOpsOf(field).map(op=>[op,operations[op]??op]),entry.op,op=>{node.items[index]=defaultRule(field,op);updateTree();drawFilters();});
          drawValue(line,field,entry);
        }else elem(line,'span').textContent='Недоступное поле '+entry.prop;
      }
      button(line,'Удалить условие',()=>{node.items.splice(index,1);updateTree();drawFilters();});
    });
    const limit=countNodes(tree)>=FILTER_MAX;
    button(area,'Добавить условие',()=>{node.items.push(defaultRule(fields[0]));updateTree();drawFilters();},limit||!fields.length);
    button(area,'Добавить выражение',()=>{node.items.push({kind:'raw',data:''});updateTree();drawFilters();},limit);
    if(depth<FILTER_DEPTH)button(area,'Добавить группу',()=>{node.items.push({kind:'group',conj:'or',items:[]});updateTree();drawFilters();},limit);
  }
  const legacy=structuredClone(view.filter??[]);
  function drawFilters(){
    filters.replaceChildren();
    legacy.forEach((rule,i)=>{
      const line=elem(filters,'div');elem(line,'span').textContent=(fields.find(f=>f.id===rule.field)?.label??rule.field)+' = '+JSON.stringify(rule.value);
      button(line,'Удалить точное совпадение',()=>{legacy.splice(i,1);updates.filter=structuredClone(legacy);drawFilters();});
    });
    drawGroup(filters,tree,0);
  }
  function drawSort(){
    sortBox.replaceChildren();
    const update=()=>{updates.sort=structuredClone(sort);drawSort();};
    sort.forEach((rule,i)=>{
      const line=elem(sortBox,'div');
      select(line,'Сортировать по',fieldChoices.filter(([id])=>id===rule.field||!sort.some(s=>s.field===id)),rule.field,v=>{rule.field=v;update();});
      select(line,'Направление',[['asc','По возрастанию'],['desc','По убыванию']],rule.direction,v=>{rule.direction=v;update();});
      for(const [step,name] of [[-1,'Выше'],[1,'Ниже']])button(line,name,()=>{[sort[i],sort[i+step]]=[sort[i+step],sort[i]];update();},i+step<0||i+step>=sort.length);
      button(line,'Убрать сортировку',()=>{sort.splice(i,1);update();});
    });
    const next=fields.find(f=>!sort.some(s=>s.field===f.id));
    button(sortBox,'Добавить сортировку',()=>{sort.push({field:next.id,direction:'asc'});update();},!next);
  }
  for(const f of fields){
    const label=elem(sumBox,'label');elem(label,'span').textContent=f.label??f.id;
    const choices=Object.entries(summaries).filter(([key])=>offers(summaryKind(f),key));
    select(label,'Итог '+(f.label??f.id),[['','Без итога'],...choices],totals[f.id],v=>{if(v)totals[f.id]=v;else delete totals[f.id];updates.summaries={...totals};});
  }
  refreshGroups=()=>{
    if(disposed)return;
    groupBox.replaceChildren();
    const effective={...view,...updates};
    for(const id of [...new Set([effective.group,effective.subgroup])].filter(Boolean)){
      const f=fields.find(item=>item.id===id);if(!f)continue;
      elem(groupBox,'h5').textContent=f.label??id;
      const settings=prefs[id]??{};
      const set=(key,value)=>{prefs[id]={...prefs[id],[key]:value};updates.groupPrefs=structuredClone(prefs);};
      for(const [key,label] of [['order','Порядок групп'],['hidden','Скрытые группы'],['collapsed','Свёрнутые группы']]){
        const wrap=elem(groupBox,'label');elem(wrap,'span').textContent=label+' · по одному значению на строку';
        const entries=settings[key]??[];
        input(wrap,label,entries.filter(x=>x!=='').join('\n'),v=>{
          const names=[...new Set(v.split(/\r?\n/).filter(x=>x.length))];
          if(prefs[id]?.[key]?.includes(''))names.push('');
          set(key,names);
        },'lines');
        toggle(wrap,'Без значения · '+label,entries.includes(''),on=>{
          const names=(prefs[id]?.[key]??[]).filter(x=>x!=='');if(on)names.push('');set(key,names);
        });
      }
      toggle(groupBox,'Скрыть пустые группы',settings.hideEmpty,v=>set('hideEmpty',v));
      toggle(groupBox,'Обратный порядок',settings.desc,v=>set('desc',v));
    }
  };
  drawFilters();drawSort();refreshGroups();
  return {refreshGroups,validate(){checkRules(tree,fields);},dispose(){disposed=true;for(const root of roots)root.remove();}};
}
