import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const hosts=['.buba-portable-view','.buba-portable-record','.buba-portable-popover'];
const standalone=':where('+hosts.join(', ')+')';
const owned=':where('+hosts.flatMap(host=>[host,host+' *']).join(', ')+')';
const firstNode=selector=>selectorParser().astSync(selector).first.first;
const boundary=firstNode(owned);
const bodyScope=firstNode(standalone);
const owners=firstNode(':is([data-type="bases"], [data-type="buba-bases-portable"])');
const ownLeaf='.workspace-leaf-content.buba-base-own-tab[data-type="buba-bases-portable"]';
const leafBoundary=firstNode(':where('+ownLeaf+', '+ownLeaf+' *)');

const nativePhoneTableSelector=[
  'body.is-phone.has-buba-table-keyboard-reduction:has(.workspace-leaf.mod-active',
  '.workspace-leaf-content[data-type=bases]',
  '.view-content',
  '.bases-view',
  '.buba-base',
  '.buba-base-scroll-y',
  '.buba-base-table-scroll)',
  '.app-container',
].join('>');
const nativeBasesAttribute=/\[data-type=(?:"bases"|'bases'|bases)\]/;

export function renameTableKeyboardState(source){
  return source
    .replaceAll('has-buba-table-keyboard-reduction','has-buba-portable-table-keyboard-reduction')
    .replaceAll('--buba-table-viewport-height','--buba-portable-table-viewport-height')
    .replaceAll('--buba-table-layout-reduction','--buba-portable-table-layout-reduction');
}

// A subject-node filter preserves the release's selector specificity, ancestor tests and sibling relations.
// It also covers sheets added directly to the document body by the original components.
const scopeRule=selectorParser(list=>{
  for(const selector of list.nodes){
    if(!selector.nodes.length)continue;
    selector.walkAttributes(attribute=>{
      if(attribute.attribute==='data-type'&&attribute.operator==='='&&attribute.value==='bases')
        attribute.replaceWith(owners.clone());
    });
    const nodes=selector.nodes;
    const tail=nodes.slice(nodes.findLastIndex(node=>node.type==='combinator')+1);
    const body=tail.find(node=>node.type==='tag'&&node.value==='body');
    if(body){
      body.replaceWith(bodyScope.clone());
      continue;
    }
    // Buba's document title lives inside the view, while Obsidian's title is its sibling.
    let ownTab=false;
    selector.walkClasses(node=>{if(node.value==='buba-base-own-tab')ownTab=true;});
    const scope=ownTab?leafBoundary:boundary;
    const pseudo=tail.find(node=>node.type==='pseudo'&&(/^::/.test(node.value)||/^:(?:before|after|first-line|first-letter)$/.test(node.value)));
    if(pseudo)selector.insertBefore(pseudo,scope.clone());
    else selector.append(scope.clone());
  }
});

export function scopeReleasedStyles(css){
  const parsed=postcss.parse(css,{map:false});
  parsed.walkRules(rule=>{
    if(rule.parent?.type==='atrule'&&rule.parent.name.endsWith('keyframes'))return;
    if(rule.selector.includes("__buba-data/bases")&&rule.selector.startsWith('.nav-folder:has(')){
      rule.remove();return;
    }
    // The app container contains the portable view, so put the ownership check inside :has().
    if(rule.selector.startsWith('body.is-phone.has-buba-table-keyboard-reduction:has(')&&
      selectorParser().processSync(rule.selector,{lossless:false})
        .replace(nativeBasesAttribute,'[data-type=bases]')===nativePhoneTableSelector){
      rule.selector=renameTableKeyboardState(rule.selector
        .replace(nativeBasesAttribute,'[data-type="buba-bases-portable"]')
        .replace('.view-content','.view-content.buba-portable-view'));
      rule.walkDecls('max-height',declaration=>{
        declaration.value=renameTableKeyboardState(declaration.value);
      });
      return;
    }
    const selector=rule.selector.replace(/body(:is\(\.buba-tree-lines-grey,\s*\.buba-tree-lines-color\))/g,
      'body '+standalone+'$1');
    rule.selector=scopeRule.processSync(selector);
  });
  return parsed.toString();
}
