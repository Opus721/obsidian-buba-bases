import {ATTACHMENT_LIMIT_OPTIONS,DEFAULT_ATTACHMENT_LIMIT_BYTES} from '../src/model/attachment-limits.mjs';

export const agentHelp={
  usage:'node buba-bases.cjs <command> <file.bubabase> [arguments]',
  help:['help','--help'],
  commands:{
    read:['inspect','tables','schema [tableId]','capabilities [tableId]','rows [tableId]',
      'search query [tableId [offset head]]','row rowId [tableId]','cell rowId fieldId [tableId]',
      'view viewId [tableId]','history','field-history operationId [tableId [rowId]]',
      'graph-value rowId fieldId [tableId]','audit-graph','dependencies'],
    records:['record-settings [tableId]','templates [tableId]','template templateId [tableId]',
      'due localMinute [tableId]','discussion rowId [tableId]','discussion-all rowId [tableId]',
      'people [all]','person personId','reminders [all]','due-reminders localMinute'],
    write:['create title','create-preset preset title','plan request.json','apply request.json','field-impact request.json'],
    attachments:['attachments','extract member output','plan-attachment request.json input','import-attachment request.json input',
      'list-assets','asset-uses assetId','export-asset assetId output','clean-without-asset assetId new.bubabase'],
    exchange:['export-csv output.csv [tableId [viewId]]','plan-csv request.json input.csv','import-csv request.json input.csv',
      'export-exchange output-directory','plan-exchange directory','import-exchange directory'],
    maintenance:['validate-format','upgrade-copy new.bubabase','backup new.bubabase','recover new.bubabase'],
  },
  attachmentLimits:{operation:'attachment.configureLimit',bytes:ATTACHMENT_LIMIT_OPTIONS,defaultBytes:DEFAULT_ATTACHMENT_LIMIT_BYTES},
  requestOperations:'See docs/CLI.md for plan/apply operations and request fields.',
  search:'Find active rows by ID or title. Pass nextOffset and head together to continue.',
};
