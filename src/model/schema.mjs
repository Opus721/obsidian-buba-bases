import {parseField, isFieldType, newerField} from './buba-fields.mjs';

// Retain the source JSON for serialization, even where an old display codec only understands part of a field.
export function inspectSchema(fields) {
  if (!Array.isArray(fields)) throw Error('Expected an ordered field array');
  const ids = new Set(), keys = new Set(), unreadable = [];
  const parsed = fields.map(raw => {
    const field = parseField(raw);
    if (!field) throw Error('Invalid field schema');
    if (ids.has(field.id) || keys.has(field.prop)) throw Error('Duplicate field identity or property');
    ids.add(field.id);
    keys.add(field.prop);
    if (!isFieldType(raw.type) || newerField(field)) unreadable.push(field.id);
    return field;
  });
  return {fields:parsed,unreadable};
}
export function renameField(document, request) {
  if (document.version !== 1 || !Array.isArray(document.required) || document.required.length) throw Error('Unsupported document version or required feature');
  if (!Number.isSafeInteger(document.revision) || document.revision < 0 || !Number.isSafeInteger(document.revision + 1)) throw Error('Invalid revision');
  if (request.documentId !== document.id || !request.documentId || request.revision !== document.revision) throw Error('Document revision conflict');
  if (document.locked === true) throw Error('Document locked');
  if (typeof request.label !== 'string' || !request.label.trim()) throw Error('Empty field name');
  const schema = inspectSchema(document.fields);
  if (schema.unreadable.length) throw Error('Unknown field definition; preserve original');
  const i = schema.fields.findIndex(f => f.id === request.fieldId);
  if (i < 0) throw Error('Unknown field');
  if (document.fields[i].locked === true) throw Error('Field locked');
  if (document.fields[i].label === request.label) return document;
  const fields = document.fields.slice();
  fields[i] = {...fields[i], label:request.label};
  return {...document,fields,revision:document.revision + 1};
}
