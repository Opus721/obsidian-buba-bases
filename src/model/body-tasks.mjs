const marker=/^[ \t]*(?:(?:>[ \t]*|(?:[-+*]|\d{1,9}[.)])[ \t]+))*(?:[-+*]|\d{1,9}[.)])[ \t]+\[([ xX])\](?=[ \t]|$)/;

export function taskMarker(text){
  const match=marker.exec(text);
  if(!match)return null;
  return {index:match[0].length-2,mark:match[1]};
}

// Only the marker at the captured line changes. Keep the original indentation, body, and line endings.
export function setBodyTask(body,lineNumber,expected,checked){
  if(!Number.isSafeInteger(lineNumber)||lineNumber<0)return null;
  let start=0,line=0;
  const ends=/\r\n|\r|\n/g;
  while(line<lineNumber){
    const end=ends.exec(body);if(!end)return null;
    start=ends.lastIndex;line++;
  }
  const next=ends.exec(body);
  const task=taskMarker(body.slice(start,next?.index));
  if(!task||task.mark!==expected)return null;
  if(checked===(task.mark!==' '))return body;
  const index=start+task.index;
  return body.slice(0,index)+(checked?'x':' ')+body.slice(index+1);
}
