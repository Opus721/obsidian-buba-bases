import {Setting} from 'obsidian';
import {needsValue,RULES_MAX} from '../model/released-views.mjs';
import {colorOps} from '../model/color-rules.mjs';
export function showColorSettings(scope,table,view,updates){
  const details=scope.createEl('details');details.createEl('summary',{text:'Условные цвета'});
  const box=details.createDiv(),fields=table.fields.filter(f=>!f.portableArchive),rules=structuredClone(view.colorRules||[]);
  function update(){updates.colorRules=structuredClone(rules);}
  const choices=(b,pairs,v,set)=>{for(const [k,label] of pairs)b.addOption(k,label);b.setValue(v).onChange(set);};
  function draw(){
    box.empty();
    rules.forEach((rule,idx)=>{
      const field=fields.find(f=>f.id===rule.prop);
      if(!field)return;
      const setting=new Setting(box).setName('Правило '+(idx+1));
      setting.addDropdown(b=>choices(b,fields.map(f=>[f.id,f.label]),field.id,id=>{
        rule.prop=id;rule.op=colorOps(fields.find(f=>f.id===id))[0];delete rule.value;update();draw();
      }));
      setting.addDropdown(b=>choices(b,colorOps(field).map(op=>[op,op]),rule.op,op=>{rule.op=op;update();draw();}));
      if(needsValue(rule.op))setting.addText(b=>b.setValue(String(rule.value??'')).onChange(v=>{rule.value=v;update();}));
      setting.addText(b=>b.setPlaceholder('Цвет или #rrggbb').setValue(rule.color).onChange(v=>{rule.color=v;update();}));
      setting.addDropdown(b=>choices(b,[['background','Фон'],['accent','Полоса']],rule.target,x=>{rule.target=x;update();}));
      if(idx>0)setting.addExtraButton(b=>b.setIcon('arrow-up').setTooltip('Выше').onClick(()=>{[rules[idx-1],rules[idx]]=[rule,rules[idx-1]];update();draw();}));
      setting.addExtraButton(b=>b.setIcon('x').setTooltip('Удалить правило').onClick(()=>{rules.splice(idx,1);update();draw();}));
    });
    new Setting(box).addButton(b=>b.setButtonText('Добавить правило').setDisabled(!fields.length||rules.length>=RULES_MAX).onClick(()=>{
      rules.push({id:crypto.randomUUID(),prop:fields[0].id,op:'isNotEmpty',color:'blue',target:'background'});update();draw();
    }));
  }
  draw();
}
