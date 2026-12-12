// Buba Obsidian 34ff2046fb9f5aead99b8a97de643680f0b9a65b (MIT). See vendor/README.md.

// vendor/buba-obsidian/src/core/i18n/index.ts
var PSEUDO = "en-XA";
var current = "en";
function translate(dictionary, key, vars, languageOverride) {
  const selected = languageOverride ?? current;
  const pseudo = selected === PSEUDO;
  const language = pseudo ? "en" : selected;
  const own = language === "en" ? void 0 : dictionary[language]?.[key];
  const from = own === void 0 ? "en" : language;
  const entry = own ?? dictionary.en[key] ?? key;
  const count = vars?.count;
  const text = typeof entry === "string" ? entry : entry[pluralRules(from).select(typeof count === "number" ? count : Number.NaN)] ?? entry.other;
  const template = pseudo ? pseudoText(text) : text;
  return template.replace(/\{(\w+)\}/g, (whole, name) => {
    const value = vars?.[name];
    if (value === void 0) return whole;
    return typeof value === "number" ? numberFormat(from).format(value) : value;
  });
}
var plurals = /* @__PURE__ */ new Map();
var numbers = /* @__PURE__ */ new Map();
function pluralRules(language) {
  let rules = plurals.get(language);
  if (!rules) plurals.set(language, rules = new Intl.PluralRules(language));
  return rules;
}
function numberFormat(language) {
  let format = numbers.get(language);
  if (!format) numbers.set(language, format = new Intl.NumberFormat(language));
  return format;
}
function translator(dictionary, language) {
  return (key, ...args) => translate(dictionary, key, args[0], language);
}
var PLAIN = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
var ACCENTED = "\xE1\u0180\xE7\xF0\xE9\u0192\u011D\u0125\xEE\u0135\u0137\u013C\u0271\xF1\xF6\xFE\u01EB\u0155\u0161\u0163\xFB\u1E7D\u0175\u1E8B\xFD\u017E\xC1\u0181\xC7\xD0\xC9\u0191\u011C\u0124\xCE\u0134\u0136\u013B\u1E40\xD1\xD6\xDE\u01EA\u0154\u0160\u0162\xDB\u1E7C\u0174\u1E8A\xDD\u017D";
function pseudoText(text) {
  const accented = text.split(/(\{\w+\})/).map(
    (part, index) => index % 2 ? part : part.replace(/[A-Za-z]/g, (letter) => ACCENTED[PLAIN.indexOf(letter)] ?? letter)
  ).join("");
  return `[!! ${accented}${"~".repeat(Math.ceil(text.length * 0.4))} !!]`;
}

// vendor/buba-obsidian/src/core/i18n/dict/bases.ts
var en = {
  typeTitle: "Title",
  typeText: "Text",
  typeNumber: "Number",
  typeSelect: "Select",
  typeMulti: "Multi-select",
  typeDate: "Date",
  typeCheckbox: "Checkbox",
  typeUrl: "URL",
  typeEmail: "Email",
  typePhone: "Phone",
  typeFiles: "Files & media",
  typeRelation: "Relation",
  typeFormula: "Formula",
  formulaHint: "A formula of Obsidian Bases: properties, functions such as if() and now(). Ctrl+Enter saves.",
  formulaSave: "Save",
  formulaFailed: "Couldn't save the formula",
  typeFile: "File info",
  colorDefault: "Default",
  colorGray: "Gray",
  colorBrown: "Light blue",
  colorOrange: "Orange",
  colorYellow: "Yellow",
  colorGreen: "Green",
  colorBlue: "Blue",
  colorPurple: "Purple",
  colorPink: "Pink",
  colorRed: "Red",
  meaningDone: "done|complete|finished|paid|accepted",
  meaningProgress: "in progress|progress|doing|working",
  meaningCancelled: "cancel|rejected|declined",
  meaningWaiting: "paus|wait|hold|blocked",
  meaningTodo: "not started|todo|to do|backlog",
  meaningBacklog: "backlog|someday|later",
  typeStatus: "Status",
  typePriority: "Priority",
  typeRollup: "Rollup",
  statusGroupTodo: "Not started",
  statusGroupProgress: "In progress",
  statusGroupDone: "Done",
  statusNotStarted: "Not started",
  statusInProgress: "In progress",
  statusDone: "Done",
  priorityUrgent: "Urgent",
  priorityHigh: "High",
  priorityMedium: "Medium",
  priorityLow: "Low",
  priorityNone: "No priority",
  formatPlain: "Number",
  formatPercent: "Percent",
  summarySum: "Sum",
  summaryAverage: "Average",
  summaryMin: "Min",
  summaryMax: "Max",
  summaryFilled: "Filled",
  summaryEmpty: "Empty",
  summaryUnique: "Unique",
  summaryNone: "None",
  summaryMedian: "Median",
  summaryRange: "Range",
  summaryDateRange: "Date range",
  summaryChecked: "Checked",
  summaryUnchecked: "Unchecked",
  summaryPercentUnchecked: "Percent unchecked",
  summaryPercentFilled: "Percent not empty",
  summaryPercentEmpty: "Percent empty",
  summaryDays: { one: "{count} day", other: "{count} days" },
  summaryHours: { one: "{count} hour", other: "{count} hours" },
  summaryHint: "Calculate",
  layoutTable: "Table",
  layoutBoard: "Board",
  layoutList: "List",
  defaultViewName: "All rows",
  newView: "New view",
  moreViews: "All views",
  newViewNumbered: "New view {n}",
  newProperty: "New property",
  propertyNamePlaceholder: "Property name",
  newPropertyNumbered: "New property {n}",
  untitled: "Untitled",
  viewSettings: "View settings",
  newRow: "New",
  newRowButton: "New row",
  addViewFailed: "Couldn't add the view: {error}",
  newRowFailed: "Couldn't create the row: {error}",
  appendIndexUnavailable: "Obsidian has not indexed the row positions yet. Try again when the index is ready.",
  noAppendRank: "There is no room after the last row in manual order. Move that row, then try again.",
  duplicateFailed: "Couldn't duplicate the row: {error}",
  rowDuplicated: "Copy made",
  rowComment: "Comment",
  open: "Open",
  openContactLink: "Open link",
  editAddress: "Edit address",
  editPhoneNumber: "Edit phone number",
  openAsPage: "Open as page",
  deleteRow: "Delete row and its files",
  rowDeleted: 'Row "{title}" deleted',
  noValue: "No value",
  emptyTable: "No rows.",
  emptyRows: 'No rows. Press "New" to add one.',
  withoutValue: 'No "{name}"',
  dateToday: "Today",
  dateTomorrow: "Tomorrow",
  dateYesterday: "Yesterday",
  dateInDays: { one: "In {count} day", other: "In {count} days" },
  dateDaysAgo: { one: "{count} day ago", other: "{count} days ago" },
  dateNextWeek: "Next week",
  dateLastWeek: "Last week",
  dateFormatLabel: "Date format",
  timeFormatLabel: "Time format",
  highlightNearDates: "Highlight today and tomorrow",
  dateStyleDefault: "As in Buba settings",
  dateStyleRelative: "Relative",
  dateStyleLong: "Full date",
  dateStyleNumeric: "Day/Month/Year",
  dateStyleShort: "Day and month",
  dateStyleIso: "Year-Month-Day",
  timeStyleDefault: "As in Buba settings",
  timeStyle24: "24 hours",
  timeStyle12: "12 hours",
  timeStyleHidden: "Hidden",
  needNumber: "Needs a number \u2014 the value is unchanged",
  valueTooLarge: "The number is too large to keep exactly \u2014 the value is unchanged",
  valueCut: "Too long \u2014 the end was left out",
  ambiguousNumber: "The number can be read two ways (a comma or a point as thousands or as the decimal sign) \u2014 the value is unchanged. Type it without group separators, with a point for the decimals.",
  findOrCreateOption: "Search or create",
  chooseOptions: "Select options",
  chooseOption: "Select an option",
  createOption: "Create",
  deleteOption: "Delete option",
  color: "Color",
  relatedBase: "Related to base",
  noOtherBases: "No other bases yet",
                                                                                                 
  findBase: "Find a base\u2026",
  noBasesFound: "No bases found",
  insText: "Text",
  insH1: "Heading 1",
  insH2: "Heading 2",
  insH3: "Heading 3",
  insBullet: "Bulleted list",
  insNumber: "Numbered list",
  insTodo: "To-do list",
  insQuote: "Quote",
  insCallout: "Callout",
  insTable: "Table",
  insDivider: "Divider",
  insCode: "Code block",
  insMermaid: "Mermaid diagram",
  mermaidCopy: "Copy diagram",
  mermaidEdit: "Edit diagram",
  mermaidOpen: "Expand diagram",
  mermaidDelete: "Delete diagram",
  mermaidAmbiguous: "Select a unique passage near the diagram to comment on it.",
  insDiagramIdea: "Idea",
  insDiagramInProgress: "In progress",
  insDiagramDone: "Done",
  insToc: "Table of contents",
  insPage: "Page",
  insBase: "New base",
  insBaseView: "View of an existing base",
  dateEndDate: "End date",
  dateTimePlaceholder: "Time",
  dateStartTime: "Start time",
  dateEndTime: "End time",
  dateClearTime: "Clear time",
  dateClearStartTime: "Clear start time",
  dateClearEndTime: "Clear end time",
  dateTimeChooseDay: "Choose a day to save the time.",
  dateRangeChanged: "The range or its field changed. The current values were kept.",
  dateEndProp: "{name} end",
  // More words the «/» search finds an item by, besides its label and the item's own English words.
  insWordsPage: "document note",
  insWordsBase: "collection",
  insWordsBaseView: "inline embed",
  insWordsText: "body",
  insWordsH1: "large",
  insWordsH2: "medium",
  insWordsH3: "small",
  insWordsBullet: "unordered",
  insWordsNumber: "numeric",
  insWordsTodo: "checklist",
  insWordsQuote: "citation",
  insWordsCallout: "admonition",
  insWordsTable: "markdown",
  insWordsDivider: "rule",
  insWordsCode: "snippet",
  insWordsMermaid: "diagram chart",
  insWordsToc: "contents",
  menuFormatting: "Formatting",
  menuParagraph: "Paragraph",
  menuInsert: "Insert",
  slashMove: "to move",
  slashInsert: "to insert",
  slashClose: "to close",
  pickBaseForView: "Which base to show here\u2026",
  pickView: "Which view\u2026",
  insertPlaceChanged: "The original insertion point has changed.",
  insertFailed: "Not inserted: {error}",
  tocEmpty: "Headings of the page will be listed here.",
  tocTitle: "Contents",
  newSubitem: "New sub-item",
  fillProperty: "Fill property",
  subitemsCount: { one: "{count} sub-item", other: "{count} sub-items" },
  subitemsSettings: "Sub-items",
  subShow: "Show sub-items",
  subitemsScope: "For tables and lists in this base",
  subitemsBoardScope: "For this board",
  subBoardCardHint: "Each matching parent card lists its direct sub-items.",
  subFlatParentsHint: "Matching parents show the number of direct sub-items.",
  subFlatAllHint: "Matching parents and sub-items appear separately.",
  subFlatSubsHint: "Only matching sub-items appear.",
  subExampleChild: "Sub-item {n}",
  subShowNested: "Nested",
  subShowFlat: "Flat list",
  subShowOff: "Hide sub-items",
  subShowNestedHint: "Sub-items under their parent, behind an arrow; sorting works inside each parent.",
  subShowFlatHint: "Every row on its own, sorted with the rest; a parent shows how many sub-items it has.",
  subShowOffHint: "All rows are treated as top-level rows.",
  subInclude: "Filter applies to",
  subIncParents: "Parents only",
  subIncAll: "Parents and sub-items",
  subIncSubs: "Sub-items only",
  subIncParentsHint: "Parents that match the filter, with all their sub-items; sub-items that do not match are grey.",
  subIncAllHint: "Parents and sub-items that match the filter; a parent that does not match is grey.",
  subIncSubsHint: "Only sub-items that match the filter, under their grey parents.",
  subTurnOff: "Turn off sub-items for this base",
  subTurnOffHint: "Rows and relations are kept.",
  subitemsCycle: "A row cannot be its own sub-item or a sub-item of one of its descendants.",
  milestoneChangeRefused: "The milestone schema does not allow this change to be saved.",
  subitemsParentUnavailable: "Could not restore the previous parent field because it was deleted or changed.",
  subitemsParentHintUnreadable: "This sub-items setting is not supported by this version of Buba.",
  pickerCustomize: "Customize shown properties",
  pickerShown: "Shown in the picker",
  pickerHidden: "Hidden in the picker",
  pickerFilterHere: "Filter the rows offered",
  pageShowSubpage: "Show as a link",
  pageShowInline: "Show inline",
  openBase: "Open the base",
  findIn: 'Search in "{base}"',
  chosen: "Selected",
  addMore: "Add more",
  baseRows: "Rows of the base",
  createIn: 'Create "{title}" in "{base}"',
  noFiles: "No files. Add some or drop them here.",
  download: "Download",
  showInFolder: "Show in system explorer",
  delete: "Delete",
  downloadAll: "Download all",
  addFile: "Add a file or image",
  uploadFailed: "Couldn't upload: {error}",
  addFileFailed: "Couldn't add the file: {error}",
  whereToSave: "Where to save the files",
  filesSaved: { one: "{count} file saved", other: "{count} files saved" },
  filesSaveFailed: "Saved {saved} of {total} files. {error}",
  layout: "Layout",
  propertyVisibility: "Property visibility",
  desktopPropertyVisibility: "Property visibility on desktop",
  phonePropertyVisibility: "Property visibility on phone",
  phoneFields: "Phone fields",
  beforeListTitleHint: "Status, priority and ID can go before the title.",
  beforePhoneListTitleHint: "Status and priority can go before the title.",
  copyDesktopProperties: "Copy from desktop",
  filter: "Filter",
  sort: "Sort",
  group: "Group",
  subgroups: "Sub-groups",
  none: "None",
  cardCover: "Card cover",
  boardColumns: "Board columns",
  colorColumns: "Column color",
  data: "Data",
  properties: "Properties",
  rowsFolder: "Rows folder",
  shown: "Shown",
  hidden: "Hidden",
  ascending: "Ascending",
  descending: "Descending",
  addSort: "Add sort",
  sortBy: "Sort by",
  property: "Property",
  icon: "Icon",
  type: "Type",
  fieldType: "Property type",
  relatedTo: "Related to",
  notChosen: "Not chosen",
  numberFormat: "Number format",
  formatCurrencies: "Currencies",
  decimals: "Decimal places",
  decimalsAsTyped: "As typed",
  options: "Options",
  option: "Option",
  addOption: "+ Add option",
  sortAsc: "Sort ascending",
  sortDesc: "Sort descending",
  groupByField: "Group by this property",
  makeCover: "Use as card cover",
  hideInView: "Hide in this view",
  propertyKey: "Property in notes: {key}",
  addIcon: "Add icon",
  empty: "Empty",
  writeSomething: "Write something\u2026",
  more: "More",
  exportCsv: "Export to CSV",
  exportCsvFailed: "Could not export \xAB{file}\xBB",
  iconsTab: "Icons",
  removeIcon: "Remove",
  noColor: "No color",
  customColor: "Custom color\u2026",
  iconColor: "Icon color",
  search: "Search\u2026",
  nothingFound: "Nothing found",
  clearSearch: "Clear search",
  createNamed: "Create \xAB{name}\xBB",
  // Icon search words (src/core/bases/icon-value.ts): not labels, matched in every language at once; stems are fine.
  iconWordsHome: "home|house|apartment|flat",
  iconWordsCalendar: "calendar|date|deadline|day|schedule",
  iconWordsTask: "task|todo|to do|done|check",
  iconWordsProject: "project|plan|board",
  iconWordsFolder: "folder|directory",
  iconWordsFile: "file|document|note|page",
  iconWordsMoney: "money|cash|price|payment|budget|finance|cost",
  iconWordsPerson: "person|people|contact|client|team|user",
  iconWordsStar: "star|favorite|important",
  iconWordsFlag: "flag|mark|bookmark|label",
  iconWordsMail: "mail|email|letter|inbox",
  iconWordsPhone: "phone|call|mobile",
  iconWordsTime: "time|clock|hour|timer",
  iconWordsImage: "image|picture|photo",
  iconWordsVideo: "video|film|movie",
  iconWordsMusic: "music|sound|audio|song",
  iconWordsSettings: "settings|options|gear|tools",
  iconWordsSearch: "search|find",
  iconWordsHeart: "heart|love|like",
  iconWordsWarning: "warning|alert|error|danger",
  iconWordsIdea: "idea|light bulb",
  iconWordsLink: "link|relation|connection",
  iconWordsPlace: "place|location|map|address|city",
  iconWordsShop: "shop|store|buy|cart|order",
  iconWordsBox: "box|package|delivery|parcel",
  iconWordsBook: "book|library|study|education",
  iconWordsChat: "chat|message|comment",
  iconWordsLock: "lock|password|security|key",
  iconWordsCar: "car|vehicle|transport",
  iconWordsFood: "food|kitchen|coffee|restaurant",
  iconWordsWork: "work|office|business|company",
  iconWordsTrash: "trash|delete|bin",
  iconWordsChart: "chart|graph|analytics|statistics|report",
  iconWordsRepair: "repair|build|construction|tool",
  iconWordsWeather: "weather|sun|light|cloud",
  iconWordsGift: "gift|present|holiday|party",
  iconWordsTravel: "travel|trip|flight|vacation",
  iconWordsHealth: "health|doctor|medicine|sport",
  iconWordsCat: "cat|kitten",
  iconWordsDog: "dog|puppy",
  iconWordsFish: "fish",
  iconWordsBird: "bird|feather",
  iconWordsRabbit: "rabbit|bunny|hare",
  iconWordsSquirrel: "squirrel",
  iconWordsTurtle: "turtle|tortoise",
  iconWordsRat: "rat|mouse",
  iconWordsSnail: "snail",
  iconWordsBug: "bug|insect|beetle|worm",
  iconWordsAnimal: "animal|pet|paw",
  iconUnknown: "Unknown icon: {value}",
  recent: "Recent",
  basesOff: 'Buba bases need the core plugin "Bases". Turn it on in Settings \u2192 Core plugins \u2192 Bases, then restart Obsidian.',
  prototypeOn: 'Bases are now built into Buba and replace the "Buba Bases" plugin. Turn that plugin off in Settings \u2192 Community plugins.',
  migrationStart: "Moving the prototype bases into Buba\u2026",
  migrationDone: {
    one: "{count} prototype base moved into Buba from {folders}. The folder stays as a copy: edits in it no longer reach the base.",
    other: "{count} prototype bases moved into Buba from {folders}. The folders stay as copies: edits in them no longer reach the bases."
  },
  migrationFailed: "Couldn't move the prototype bases: {error}",
  moduleOff: "Bases are turned off in Settings \u2192 Buba.",
  settingBasesGroup: "Bases",
  settingBases: "Notion-like bases",
  settingBasesDesc: "Field types, colored options, relations, files and row pages on top of Obsidian Bases; a change takes effect after Obsidian restarts.",
  fieldsLimit: "A base holds at most {count} fields. Delete a field to add a new one.",
  optionsLimit: "A field holds at most {count} options. Delete an option to add a new one.",
  rowsLimit: "This base has {count} rows, more than the {limit} Buba is tested with. All rows stay, but views may get slow.",
  fileTooBig: "Not added \u2014 larger than {size} MB: {names}. The limit is in Settings \u2192 Buba \u2192 Bases.",
  tooManyFiles: {
    one: "{count} file not added, at most 50 files at a time: {names}",
    other: "{count} files not added, at most 50 files at a time: {names}"
  },
  settingDecimalSign: "Decimal sign",
  settingDecimalSignDesc: "How every number of the bases writes its fraction, in a cell and when edited.",
  settingGroupSign: "Thousands separator",
  settingGroupSignDesc: "Between the thousands of every number of the bases: 1 500 000, 1,500,000 or 1500000.",
  signAuto: "As in the Buba language",
  decimalComma: "Comma \u2014 7,5",
  decimalPoint: "Point \u2014 7.5",
  groupSpace: "Space \u2014 1 500",
  groupComma: "Comma \u2014 1,500",
  groupPoint: "Point \u2014 1.500",
  groupNone: "None \u2014 1500",
  settingFileLimit: "Largest file in a base",
  settingFileLimitDesc: 'Larger files are not added to a "Files" field, since Obsidian Sync Standard carries files up to 5 MB and Sync Plus up to 200 MB.',
  fileLimitStandard: "5 MB (Sync Standard)",
  fileLimitPlus: "200 MB (Sync Plus)",
  viewName: "Buba base",
  panelTitle: "Bases",
  panelCommand: "Open bases panel",
  boardNeedsProperty: "A board needs a property to split it into columns. Choose one in View settings \u2192 Board columns.",
  cards: "Cards",
  cardLayout: "Card layout",
  cardCompact: "Compact",
  cardHeaderFields: "Fields in header",
  cardSize: "Card size",
  showPageIcon: "Show page icon",
  wrapText: "Wrap text",
  checked: "Checked",
  unchecked: "Unchecked",
  columnsBy: "Columns by",
  groupBy: "Group by",
  subgroupBy: "Sub-group by",
  groups: "Groups",
  hideEmptyGroups: "Hide empty groups",
  hideGroup: "Hide group",
  showGroup: "Show group",
  pinGroup: "Pin group",
  unpinGroup: "Unpin group",
  groupActions: "Group actions",
  shownInView: "Shown in view",
  beforeListTitle: "Before the title",
  moveShownProperty: "Move {name} with the up and down arrow keys",
  hiddenInView: "Hidden in view",
  hideAll: "Hide all",
  hideProperty: "Hide",
  showProperty: "Show",
  titleAlwaysShown: "The title is always shown",
  dragToMove: "Drag to move",
  removeSort: "Remove sort",
  rowIcons: "Row icons (whole base)",
  baseIcon: "Base icon",
  conditionalColor: "Conditional color",
  colorRule: "Color rule",
  addColorRule: "Add rule",
  rulesLimit: "No more than {count} rules",
  noColorRules: "A row that matches a rule is highlighted: its whole background, as in Notion, or a stripe at its left. No rules yet.",
  ruleNoValue: "choose a value",
  firstRuleWins: "A row that matches a rule is highlighted: its whole background, as in Notion, or a stripe at its left. The first rule that matches wins; drag to change the order.",
  ruleOperator: "Condition",
  ruleValue: "Value",
  ruleTarget: "Color",
  ruleBackground: "Background",
  ruleAccent: "Stripe",
  asOption: "As the option",
  deleteRule: "Delete rule",
  exactDate: "Exact date",
  laneLines: "Lines between swimlanes",
  opIs: "is",
  opIsNot: "is not",
  opContains: "contains",
  opNotContains: "does not contain",
  opGt: "greater than",
  opGte: "at least",
  opLt: "less than",
  opLte: "at most",
  opBefore: "before",
  opAfter: "after",
  opOnOrBefore: "on or before",
  opOnOrAfter: "on or after",
  opChecked: "checked",
  opUnchecked: "unchecked",
  opIsEmpty: "is empty",
  opIsNotEmpty: "is not empty",
  opInGroup: "is in group",
  opNotInGroup: "is not in group",
  opThisWeek: "is this week",
  opNext7: "is in the next 7 days",
  opOverdue: "is overdue",
  opStartsWith: "starts with",
  opEndsWith: "ends with",
  opBetween: "is between",
  opRelative: "is relative to today",
  filterCurrentView: "This view",
  filterAllViews: "All views",
  filterMode: "Match conditions",
  filterMatchAll: "All conditions",
  filterMatchAny: "Any condition",
  filterMatchNone: "None of the conditions",
  filterComputedViewOnly: "Buba-computed conditions are available for the current view.",
  filterWhere: "Where",
  filterCount: { one: "{count} filter rule", other: "{count} filter rules" },
  filterNotSaved: "The filter was not saved: Obsidian did not take it. Open the filter window of Obsidian.",
  viewUndoChanged: "Could not undo or redo the setting because the view or its file has changed.",
  viewSaveBusy: "Obsidian is saving this base. Try again when the save finishes.",
  conjAnd: "And",
  conjOr: "Or",
  conjAndHint: "Every rule must hold",
  conjOrHint: "At least one rule must hold",
  filterEmpty: "No filter rules yet",
  filterEmptyGroup: "An empty group: add a rule",
  addFilterRule: "Add filter rule",
  addFilterGroup: "Add filter group",
  addFilterGroupHint: "A group to nest more rules",
  deleteFilter: "Delete filter",
  filterObsidianWindow: "Open in the Obsidian filter window",
  filterLimit: "No more than {count} rules",
  filterRemove: "Remove",
  filterDuplicate: "Duplicate",
  filterToGroup: "Turn into group",
  filterExpression: "An expression the panel cannot show as a rule: kept as is",
  filterBlindRaw: "This expression sits among the module's own conditions and is not applied: move it out or delete it",
  filterChoose: "Choose\u2026",
  filterSearch: "Search\u2026",
  filterSearchProperty: "Search for a property\u2026",
  filterNothing: "Nothing found",
  filterMe: "Me",
  filterMeHint: "whoever the owner is named",
  filterUpdatesWithDate: "The filter updates with the current date",
  filterApplyPeriod: "Apply period",
  dateRange: "{from} \u2192 {to}",
  dateStart: "Start",
  dateEnd: "End",
  dateTypeHint: "Type a date or pick one",
  datePrevMonth: "Previous month",
  dateNextMonth: "Next month",
  monthTitle: "{month} {year}",
  relPastDay: "past day",
  relPastWeek: "past week",
  relPastMonth: "past month",
  relPastYear: "past year",
  relNextDay: "next day",
  relNextWeek: "next week",
  relNextMonth: "next month",
  relNextYear: "next year",
  relThisDay: "today",
  relThisWeek: "this week",
  relThisMonth: "this month",
  relThisYear: "this year",
  relDirPastM: "Past",
  relDirPastF: "Past",
  relDirNextM: "Next",
  relDirNextF: "Next",
  relDirThisM: "This",
  relDirThisF: "This",
  relUnitDay: "day",
  relUnitWeek: "week",
  relUnitMonth: "month",
  relUnitYear: "year",
  editView: "Edit view",
  editProperties: "Edit properties",
  duplicateView: "Duplicate view",
  deleteView: "Delete view",
  deleteViewConfirm: "Click again to delete",
  moveViewUp: "Move view up",
  moveViewDown: "Move view down",
  lockView: "Lock view",
  unlockView: "Unlock view",
  viewReadOnlyNotice: "View settings are read-only here.",
  viewLockedHint: "The view is locked: its layout, properties, filters, sorts and groups do not change. Rows can be edited.",
  viewLockedNotice: "The view is locked. Unlock it in the view tab menu.",
  viewNameTaken: 'A view named "{name}" already exists',
  viewRenamedTwice: 'Two views were named "{name}" and Obsidian opens a view by its name: this one is now "{next}"',
  outsideFilter: "Not in this filter",
  outsideFilterTip: "The view filter does not take this row: it stays here until the view is opened again",
  viewNameTwice: 'Two views are named "{name}": Obsidian opens only the first. Rename one of them',
  viewCopy: "{name} copy",
  copyLink: "Copy link",
  copyUrl: "Copy Obsidian URL",
  linkCopied: "Link copied",
  copyFailed: "Couldn't copy: {error}",
  moveFailed: "Couldn't move the card: {error}",
  commentsCount: { one: "{count} open comment", other: "{count} open comments" },
  commentsUnavailable: "Comments are unavailable: Buba journals did not open",
  pageComments: "Comments",
  pageDiscussions: "All discussions",
  pageCommentOnText: "Comment",
  commentLinkGone: "This comment was deleted",
  commentLinkNoFile: "The file of this comment is not in the vault",
  programNotOpened: 'Buba does not run programs and shortcuts: "{name}" stays in the vault',
  writeFailed: '"{name}" of "{row}" was not saved: the note is busy or its properties are broken. The value is as it was',
  renameBaseCheckLinks: "Check the links in these notes after the failed database rename:\n{paths}",
  saveFailed: "Not saved: the note is busy or its properties are broken",
  fileNotBack: "The file cannot go back: it was deleted or moved",
  rowsNotBack: "Nothing to take back: the rows of this step were deleted or moved",
  fileRemoved: 'File "{name}" removed',
  csvImport: "Rows from CSV",
  csvImported: { one: '{count} row added from "{name}".', other: '{count} rows added from "{name}".' },
  csvSkipped: {
    one: "{count} cell did not fit its field and was left out.",
    other: "{count} cells did not fit their fields and were left out."
  },
  csvSkippedDateRanges: {
    one: "Of those, {count} cell contained a date range.",
    other: "Of those, {count} cells contained date ranges."
  },
  csvEmpty: '"{name}" has no rows: the first line holds the column names, the rows come after it',
  rowRestoreFieldConflict: "Row {row} is still in {path}. Check the value and type of \u201C{field}\u201D before restoring it.",
  csvPartial: 'Import of "{name}" stopped. Rows added: {done} of {total}. {error}',
  csvUndoKept: "Kept changed or used fields and people: {count}.",
  csvPeopleUnavailable: "The people directory is unavailable.",
  csvUndoChanged: "The import settings cannot be restored safely because the underlying files changed.",
  csvOptionsFull: 'The "{field}" field has reached its option limit.',
  csvFailed: "The table was not imported: {error}",
  csvTooBig: '"{name}" has {count} rows; at most {max} are added at once. Split the table into parts and add them one by one.',
  csvProgress: 'Adding rows from "{name}": {done} of {total}',
  csvColumnsLeft: "Columns left out: {names}.",
  repeatDoneMany: {
    one: "{count} repeating task done: its next date is set.",
    other: "{count} repeating tasks done: their next dates are set."
  },
  movedFilesNotMoved: "The row was moved, but its files stayed in the first base: their folder was busy. Ctrl+Z moves the row back to them; then try again.",
  movedLinksNotRewritten: "The row was moved, but its links to its own files were not updated: the note was busy. Ctrl+Z moves the row back; then try again.",
  pageCustomize: "Customize page",
  pageDone: "Done",
  pageHeading: "Heading",
  pagePin: "Pin to heading",
  pageUnpin: "Unpin from heading",
  pagePinProperty: "Pin a property",
  pageAddProperty: "Add a property",
  pagePrevRow: "Previous row",
  pageBack: "Back",
  pageForward: "Forward",
  pageClose: "Close",
  pageNextRow: "Next row",
  pageLabels: "Property labels",
  pagePinnedGroup: "Pinned",
  pageTabsSection: "Tabs",
  pageOpenHow: "How to open",
  pinnedLayout: "Pinned properties",
  pinnedLayoutRow: "Single row",
  pinnedLayoutWrap: "Wrap",
  pinnedShowLabels: "Show captions",
  pinnedTagDisplay: "Labels",
  pinnedTagsGrouped: "Grouped",
  pinnedTagsIndividual: "Individually",
  pageStructure: "Structure",
  pageSimple: "Simple",
  pageTabbed: "Tabs",
  pageContent: "Content",
  pageAddTab: "Add tab",
  pageTabOffers: "Rows that link here",
  pageOtherBase: "Any base",
  pageTabKey: "Which property links to this page",
  pageFindLinkProp: "Find a property\u2026",
  pageTabRepairHint: "This tab points to the wrong side of a relation. Choose its stored property in Customize page.",
  pageTabRepairManual: "Choose a base and stored link property\u2026",
  pageTabRepair: "Use {base} \u2192 {key}",
  pageNoLinkProps: "This base has no property that can link to a page",
  pageTabName: "Tab name",
  pageDeleteTab: "Remove tab",
  pageTabFailed: "Couldn't show the tab: {error}",
  pageProperties: "Properties",
  pagePropsCollapsed: "Collapse properties",
  pageNoGroup: "No group",
  pageHidden: "Hidden",
  pageHide: "Hide on the page",
  pageNewGroup: "New group",
  pageGroupName: "Group name",
  pageGroupPropertyFailed: "The property \u201C{name}\u201D was created. Its group could not be saved.",
  pageRetryPropertyPlacement: "Retry placing \u201C{name}\u201D",
  pagePropertyCreateFailed: "Could not save the new property.",
  pagePropertyShowFailed: "The property \u201C{name}\u201D was saved. It could not be added to the current view.",
  pagePropertyTypeFailed: "The property \u201C{name}\u201D was saved as \u201C{type}\u201D. The requested type could not be saved.",
  pageGroupChoice: "{name} ({index} of {count})",
  pageDeleteGroup: "Delete group",
  pagePlace: "Place on the page",
  pageDiscussion: "Page discussion",
  pagePropIcons: "Property icons",
  pageFullWidth: "Full width",
  pageOpenIn: "Open rows in",
  otherGroups: { one: "Others ({count})", other: "Others ({count})" },
  tooManyGroups: '"{name}" has {count} different values: the board shows the first {max} columns, the rest are in "Others". A select property suits a board better.',
  pagePage: "Page",
  openCenter: "Center window",
  openPage: "Full page",
  openAsNote: "Open as a note",
  pageAddFiles: "Add files",
  pageAddFile: "Add file",
  pageFileSource: "Read from the file property \u201C{name}\u201D.",
  pageOpenRowsOnly: "Only open rows are included.",
  pageComputed: "This value is calculated automatically.",
  pageFormulaSource: "Calculated by the formula \u201C{name}\u201D.",
  pageCountSource: "Counts rows linked through \u201C{relation}\u201D. Change those links to update the count.",
  pageRollupSource: "\u201C{operation}\u201D uses \u201C{property}\u201D in rows linked through \u201C{relation}\u201D.",
  pageRollupOnly: "Included values: {values}.",
  pageRemoveFile: "Remove file",
  pageSaveFailed: "Couldn't save the page layout: {error}",
  reverseBroken: "The relation this side shows is gone: open its base's field settings.",
  unlink: "Remove link",
  removeSelectedValue: "Remove \u201C{name}\u201D",
  linkRow: "Link",
  relFilterOn: "Only rows that meet the relation filter.",
  relFilterOff: "All rows, the relation filter is off here.",
  relFilterApply: "Apply the filter",
  relFilterShowAll: "Show all",
  replaceWith: "Replace with",
  moreRowsHint: "{count} more: type to narrow the list",
  noRowsToLink: "No rows to link",
  linkAllShown: "Link all shown ({count})",
  limitOne: "One link",
  limitNone: "No limit",
  addSubitem: "Add sub-item",
  hideSubitems: "Hide sub-items",
  showSubitems: "Show sub-items",
  parentItem: "Parent item",
  subItems: "Sub-items",
  subitemsFiltered: "{shown} of {total}",
  subitemsReset: "Clear search and filters",
  subitemsPropsHint: "Choose what appears beside each sub-item in this window.",
  subitemsFilterHint: "Show sub-items that match all conditions.",
  noConditions: "No conditions yet",
  addCondition: "Add a condition",
  condition: "Condition",
  deleteCondition: "Delete condition",
  reverseHint: 'The other side of "{field}" in {base}: the rows that link here. Editing it writes the links there.',
  relationLimit: "Limit",
  limitHint: "With one link, a new pick replaces the current one.",
  twoWay: "Show in {base}",
  pickerProps: "Properties in the picker",
  pickerPropsHint: "Shown beside each row of {base} when you pick it, in this order.",
  pickerFilter: "Which rows to offer",
  pickerFilterHint: "The picker offers only rows of {base} that meet every condition.",
  addOptionTo: "Add an option to {group}",
  defaultMark: "default",
  statusDefault: "Default",
  statusAsCircle: "Circle",
  statusAsCheckbox: "Checkbox",
  statusLook: "Look",
  showLabel: "Label beside the mark",
  peopleOne: "One person at most",
  settingPeople: "People",
  settingPeopleDesc: "One list for the vault: people and agents a \xABPeople\xBB field picks from. Individual icons appear in the \xABIcons\xBB mode.",
  noPeople: "No people yet",
  newPerson: "New person",
  dropVaultFiles: "Drop files from this vault to attach them.",
  deletePersonNamed: "Remove \u201C{name}\u201D from the directory?",
  newPersonNamed: "New person \xAB{name}\xBB",
  personName: "Name",
  personKind: "Who",
  personKindPerson: "Person",
  personKindAgent: "Agent",
  personIcon: "Icon",
  personIconLetter: "Letter",
  personShuffle: "Shuffle",
  personMe: "You \u2014 the owner of the vault",
  personMeKept: "\xABMe\xBB stays: a new row and what you do by hand are yours.",
  personTaken: "\xAB{name}\xBB is already in the list",
  add: "Add",
  typePeople: "People",
  typeMark: "Mark",
  findOrAddPerson: "Search or add a person",
  choosePeople: "Choose people",
  choosePerson: "Choose a person",
  vaultPeople: "Vault people",
  peopleOptionOrder: "People order",
  savePerson: "Save",
  tplFiles: "Files",
  addFileCamera: "Take a photo",
  addFilePhotos: "Photos and videos",
  addFileAny: "File",
  relatedHere: "Related to this page",
  relatedHereHint: "Rows that link to the note the base is embedded in. The embed gets a view of its own: the base opened on its own and its other embeds stay as they are.",
  relatedHereAny: "Any link to this page",
  relatedHereVia: "Through \xAB{name}\xBB",
  relatedHereNoEmbed: "Works in a base embedded in a note, not in a base block written in the note.",
  cmdNewTask: "Bases \u2014 new task",
  cmdNewRow: "Bases \u2014 new row in the open base",
  cmdOpenTasks: "Bases \u2014 open \xABTasks\xBB",
  cmdMarkDone: "Bases \u2014 mark the row under the pointer or open done or not done",
  cmdSetStatus: "Bases \u2014 change the status of the row under the pointer or open",
  cmdSetPriority: "Bases \u2014 change the priority of the row under the pointer or open",
  cmdSetAssignee: "Bases \u2014 change the assignee of the row under the pointer or open",
  cmdSetDue: "Bases \u2014 change the due date of the row under the pointer or open",
  cmdUndo: "Undo in base",
  cmdRedo: "Redo in base",
  redoAction: "Redo",
  cmdNoRow: "Point at a row of a base or open its page first.",
  cmdNoBase: "Open a base first.",
  cmdNoField: "\xAB{base}\xBB has no field for this.",
  statusGroup: "Group",
  statusBacklog: "Backlog",
  statusCancelled: "Cancelled",
  rollupOriginal: "Show original",
  rollupUnique: "Show unique values",
  rollupComputedHint: "A formula of the other base is computed only in its own views: the rollup can count its rows, not sum it up.",
  rollupCount: "Count all",
  rollupCountValues: "Count values",
  rollupCountUnique: "Count unique values",
  rollupPercentChecked: "Percent checked",
  rollupPercentGroup: "Percent per group",
  rollupEarliest: "Earliest date",
  rollupLatest: "Latest date",
  rollupNeedsRelation: "A rollup sums up a relation: add a relation property first.",
  rollupRelation: "Relation",
  rollupProperty: "Property",
  rollupCalculate: "Calculate",
  rollupGroup: "Group",
  rollupHint: `Calculated from the related rows on this device; Obsidian's own sort and filter do not see it: use the view's sort and "More conditions".`,
  relatedFrom: "Related from {name}",
  ownFilter: "More conditions",
  ownFilterHint: `Rows must meet every condition, besides the filter. Here are rollups, reverse links, status groups, "overdue" and "this week", which Obsidian's filter does not test.`,
  ownFilterAny: "Any one condition is enough",
  ownFilterHintAny: 'Rows must meet at least one condition, besides the filter. Here are rollups, reverse links, status groups, "overdue" and "this week", which the Obsidian filter does not test.',
  pageTextNotSaved: "Page text not saved: {error}",
  otherVersion: "Other version \u2014 {when}",
  bothVersionsKept: "These lines were changed both here and elsewhere. Both versions are kept in the text: the other one in a block below.",
  typeTags: "Obsidian tags",
  tplLabels: "Labels",
  sectionTitle: "Bases and pages",
  newPage: "New page",
  newBase: "New base",
  addInside: "Add a page inside",
  itemOpen: "Open",
  itemOpenNewTab: "Open in new tab",
  itemRename: "Rename",
  itemDuplicate: "Duplicate",
  itemMoveTo: "Move to\u2026",
  bulkPickerPartial: "The change was saved for {done} of {total} rows. Undo reverses the confirmed changes together.",
  bulkPickerNotSaved: "The selection could not be saved for any row.",
  rowDeleteExternalLink: "A link in {source} still uses an attachment of this row. Update the link before deleting the row.",
  rowFileLinksIndexing: "Wait for Obsidian to finish indexing links, then try again.",
  rowMoveSubitems: "The row \u201C{name}\u201D belongs to a sub-item tree. Remove its parent or child links before moving it to another base.",
  rowMoveExternalLink: "Moving these files would break a link in {source}. Update that link before moving the row.",
  cardMoveTo: "Move on the board\u2026",
  itemDelete: "Delete",
  moveToTop: "Top of the section",
  moveTitle: "Move \xAB{name}\xBB to",
  cleanUp: "Remove extra files\u2026",
  baseSizeLine: { one: "{count} row \xB7 {files} \xB7 {size}", other: "{count} rows \xB7 {files} \xB7 {size}" },
  filesCount: { one: "{count} file", other: "{count} files" },
  deletePageTitle: "Delete page \xAB{name}\xBB?",
  deleteBaseTitle: "Delete base \xAB{name}\xBB?",
  deleteBaseText: "The whole base folder goes: {size}. Pages that embed it will show \xABBase deleted\xBB.",
  deleteInsideText: {
    one: "With it, {count} item inside it: {names}.",
    other: "With it, {count} items inside it: {names}."
  },
  deleteConfirm: "Delete",
  cancel: "Cancel",
  itemDeleted: "\xAB{name}\xBB moved to the trash",
  deleteFailed: "Not deleted: {error}",
  deleteStaged: "An earlier deletion left files at {staging}. Check that folder and {path} before deleting this base.",
  createFailed: "Not created: {error}",
  baseDeleted: "Base deleted",
  baseDeletedNamed: "Base \xAB{name}\xBB deleted",
  copyOf: "{name} (copy)",
  cleanTitle: "Remove extra files of \xAB{name}\xBB",
  cleanText: "These belong to nothing in the base. They go only after you confirm.",
  cleanNothing: "Nothing to clean up in \xAB{name}\xBB",
  cleanFilesRow: "Files of a deleted row",
  cleanUnreadable: "Unreadable field description",
  cleanDuplicate: "Second description of \xAB{prop}\xBB",
  cleanNoForward: "Other side of a removed relation \xAB{prop}\xBB",
  cleanNoRelation: "Rollup \xAB{prop}\xBB over a removed relation",
  cleanTotal: "Total: {files} \xB7 {size}",
  cleanConfirm: "Move to trash",
  cleanDone: "Moved to the trash: {files} \xB7 {size}",
  pageCrumb: "Page",
  deletePage: "Delete page",
  pageDeleted: "Page \xAB{title}\xBB moved to the trash",
  tagsPick: "Choose or create tags",
  pinnedLabelCount: { one: "{count} label", other: "{count} labels" },
  pinnedSummary: "{name}: {first} and {count} more",
  tagsFind: "Find or create a tag",
  tagsCreate: "Create",
  tagsNone: "No tags in the vault yet",
  tagsTaken: "The base has a \xABtags\xBB property already: the tags field is that property.",
  nameTitle: "Name",
  deleteInsideBases: {
    one: "The base inside goes with all its rows and files: {size}.",
    other: "The {count} bases inside go with all their rows and files: {size}."
  },
  duplicateTitle: "Duplicate \xAB{name}\xBB",
  duplicateInsideText: {
    one: "Inside it: {names}. Copy it too?",
    other: "Inside it: {count} items \u2014 {names}. Copy them too?"
  },
  duplicateOnlyPage: "Only the page",
  duplicateWithInside: "With what is inside",
  copyProgress: "Copying \xAB{name}\xBB: {done} of {total}",
  pagesInside: "Inside this page",
  twoWayOffTitle: "Stop showing the relation in \xAB{base}\xBB?",
  twoWayOffText: "The field \xAB{field}\xBB leaves the views of \xAB{base}\xBB. The links stay in \xAB{links}\xBB \u2014 turn it on again and the same field comes back to its place.",
  twoWayOffRollups: {
    one: "The rollup built on it goes empty until then: {names}.",
    other: "{count} rollups built on it go empty until then: {names}."
  },
  twoWayOffButton: "Stop showing",
  ownHidden: {
    one: "Hidden by Buba's conditions: {count} row",
    other: "Hidden by Buba's conditions: {count} rows"
  },
  ownEdit: "Edit conditions",
  ownBadge: { one: "+{count} Buba condition", other: "+{count} Buba conditions" },
  blindFilter: "Obsidian's filter uses {names}: Buba computes it, Obsidian sees no value there. Filter by it in",
  blindFilterNotice: "Obsidian's filter uses {names}, which Buba computes: Obsidian sees no value there, so the table may be empty. Use View settings \u2192 More conditions.",
  relNowIn: "now in {title}",
  relMoveDetails: "Move link",
  relMoveText: "This row links to \xAB{from}\xBB. Adding it here moves the link to \xAB{to}\xBB.",
  moveRowsTitle: { one: "Move {count} row of \xAB{base}\xBB?", other: "Move {count} rows of \xAB{base}\xBB?" },
  moveRowsText: {
    one: "\xAB{field}\xBB holds one link: {count} row moves here from another, into \xAB{title}\xBB.",
    other: "\xAB{field}\xBB holds one link: {count} rows move here from others, into \xAB{title}\xBB."
  },
  moveRowsButton: "Move",
  copiedBasesRepaired: {
    one: "A base folder was copied by hand: \xAB{names}\xBB got its own id, so it no longer shows the rows of the original.",
    other: "{count} base folders were copied by hand: {names} got their own ids, so they no longer show the rows of the originals."
  },
  limitHintReverse: "This is the limit of \xAB{field}\xBB in \xAB{base}\xBB, the other side of this relation: with one link, a row there links to one row here, and a new pick replaces the current one.",
  indexingNote: "Obsidian is indexing the vault \u2014 the base's rows and summaries will be updated when it is done.",
  repeatAfter: { one: "{count} day after done", other: "{count} days after done" },
  repeatEveryDay: { one: "Every day", other: "Every {count} days" },
  repeatEveryWeek: { one: "Every week", other: "Every {count} weeks" },
  repeatEveryMonth: { one: "Every month", other: "Every {count} months" },
  repeatEveryYear: { one: "Every year", other: "Every {count} years" },
  repeatLastDay: "on the last day",
  repeatMonthDay: "on day {day}",
  qaToday: "today",
  qaTomorrow: "tomorrow|tmr",
  qaAfterTomorrow: "overmorrow",
  qaSunday: "sunday",
  qaMonday: "monday|mon",
  qaTuesday: "tuesday|tue|tues",
  qaWednesday: "wednesday|wed",
  qaThursday: "thursday|thu|thur|thurs",
  qaFriday: "friday|fri",
  qaSaturday: "saturday",
  qaOn: "on|by",
  qaAtTime: "at",
  pageFilesUnverified: "The original page is unavailable.",
  pageFilesKept: "Page attachments kept for verification: {paths}",
  qaVersion: "version|release",
  qaKeepDate: "Keep \u201C{text}\u201D in the title",
  qaIn: "in",
  qaOne: "a|an|one",
  qaDays: "day|days",
  qaWeeks: "week|weeks",
  qaMonths: "month|months",
  qaYears: "year|years",
  qaUrgent: "urgent",
  qaHigh: "high",
  qaMedium: "medium|med",
  qaLow: "low",
  repeatWordEvery: "every",
  repeatWordAfterDone: "after done",
  repeatWordLast: "last",
  repeatWordDaily: "daily",
  repeatWordWeekly: "weekly",
  repeatWordMonthly: "monthly",
  repeatWordYearly: "yearly|annually|annual",
  repeatWordOnce: "once",
  repeatWordPer: "a|an|per|every",
  repeatWordBy: "on",
  repeatWordAnd: "and",
  repeatWordTwo: "two|other|second",
  repeatWordThree: "three|third",
  repeatWordMonthDay: "of|the|month",
  repeatOrdinalEnd: "st|nd|rd|th",
  repeatPhraseWeekdays: "weekdays|weekday|on weekdays|every weekday|workdays|on workdays|every workday|working days|on working days|every working day|business days|on business days|every business day",
  repeatPhraseWeekends: "weekends|weekend|on weekends|every weekend",
  repeatSundays: "sundays",
  repeatMondays: "mondays",
  repeatTuesdays: "tuesdays",
  repeatWednesdays: "wednesdays",
  repeatThursdays: "thursdays",
  repeatFridays: "fridays",
  repeatSaturdays: "saturdays",
  typeRepeat: "Repeat",
  typesBasic: "Basic",
  viewSectionShow: "What it shows",
  viewSectionLook: "Look",
  viewSectionBase: "Base",
  typesAdvanced: "Advanced",
  tplTasks: "Tasks",
  tplProjects: "Projects",
  tplAreas: "Areas",
  tplDue: "Due",
  tplProject: "Project",
  tplAssignee: "Assignee",
  tplAttention: "Owner attention",
  tplArea: "Area",
  tplProgress: "Progress",
  tplMe: "Me",
  tplAgent: "Agent",
  tplNeeded: "Needed",
  tplAnswered: "Answered",
  tplBacklog: "Backlog",
  tplToDo: "To do",
  tplInProgress: "In progress",
  tplDone: "Done",
  tplCanceled: "Canceled",
  tplPaused: "Paused",
  tplActive: "Active",
  tplArchived: "Archived",
  tplViewArchive: "Archive",
  tplViewActive: "Active",
  tplViewDone: "Completed",
  tplViewProjects: "Projects",
  tplViewFinished: "Completed",
  tplViewAttention: "Attention",
  tplViewResources: "Resources",
  tplViewAreasActive: "Active",
  tplTabMine: "Mine",
  tplTabAgents: "Agents",
  tplTabAttention: "Needs attention",
  dateOverdue: "Overdue",
  dateNext7: "Next 7 days",
  dateLater: "Later",
  dateNone: "No date",
  templatePlaceholder: "Choose a template for the new base",
  templateEmpty: "Empty",
  templateEmptyNote: "A table with the title alone",
  templateTasksNote: "A task list by due date with repeats and quick add",
  templateProjectsNote: "Projects with tasks and areas: a board by status, progress, task tabs",
  templateAreasNote: "Areas of life and work: active and archived",
  templateLinkTitle: "Link \xAB{name}\xBB to the tracker?",
  templateLinkText: "The vault already has {names}. Linked, the new base works with them; alone, it has no links.",
  templateLink: "Link",
  templateAlone: "Alone",
  templateMade: "Made and linked: {names}",
  dateGrouping: "Dates",
  dateGroupDay: "By day",
  dateGroupRelative: "By when",
  dateGroupWeek: "By week",
  dateGroupMonth: "By month",
  dateGroupYear: "By year",
  groupWeekOf: "Week of {date}",
  statusGrouping: "Status by",
  statusGroupOption: "Option",
  statusGroupGroup: "Group",
  textGrouping: "Text by",
  textGroupExact: "Exact",
  textGroupLetter: "First letter",
  groupSort: "Sort",
  groupSortManual: "Manual",
  groupSortAsc: "Ascending",
  groupSortDesc: "Descending",
  groupsReset: "Reset",
  groupsResetHint: "Back to the order of the values",
  hideAllGroups: "Hide all",
  showAllGroups: "Show all",
  pinColumn: "Pin column",
  unpinColumn: "Unpin",
  pinnedColumn: "Pinned column",
  pinnedColumnHint: "It and the columns right of it stand even; the values left of it hug them.",
  pinAuto: "Auto",
  listWidthReset: "Pull to widen; double-click \u2014 by the longest value",
  groupLines: "Group colour line",
  verticalLines: "Vertical lines",
  boardSubItems: "Sub-items",
  boardSubItemsCard: "Card property",
  boardSubItemsFlat: "Flat list",
  boardSubItemsOff: "Off",
  subItemsCount: { one: "{count} sub-item", other: "{count} sub-items" },
  subGroupBy: "Second grouping",
  alignColumns: "Aligned columns",
  phoneTwoLines: "Two lines on a phone",
  repeatNone: "Don't repeat",
  repeatAfterDone: "After done",
  repeatInterval: "Every",
  repeatDaysAfter: "Days after done",
  repeatDueDay: "On the due day",
  repeatSettings: "Repeat settings",
  repeatWeekdays: "Days of the week",
  repeatMonthlyOn: "Day of the month",
  repeatDoneNote: "Repeated: done on {done}, next due {next}",
  undoAction: "Undo",
  swipeDone: "Done",
  swipeUndone: "Not done",
  swipeDoneNotice: "Done: {title}",
  swipeUndoneNotice: "Not done again: {title}",
  dateClear: "Clear",
  datePick: "Another date\u2026",
  swipeDateNotice: "{field}: {value}",
  swipeDateCleared: "{field} cleared",
  quickAddTitle: "Create in one line",
  quickAddCommand: "Bases \u2014 create in one line",
  quickAddButton: "Create in one line",
  quickAddPlaceholder: "Buy a filter tomorrow !high #Repairs",
                                                                                   
  quickAddPlaceholderPhone: "Buy a filter tomorrow",
  quickAddHint: "A date (tomorrow, friday, in 3 days, 25.10), !priority (!high, !1\u2013!4), #project \u2014 taken from the line.",
  quickAddCreate: "Add",
  quickAddNoProject: "No project {word}: stays in the title",
  quickAddDone: "Task added: {title}",
  quickAddNoBase: "No tasks base yet: make one in \xABNew base\xBB \u2192 \xABTasks\xBB.",
  pageTabAddExisting: "Add existing record",
  pageTabAddExistingTask: "Add existing task",
  pageTabStampFailed: "The linked records were saved. The source page\u2019s last-edited time could not be updated.",
  pageTabHistoryFailed: "The record was added. Its undo history could not be saved.",
  pageTabLinkPartial: "Added {count} of {total} records. Reopen the menu to add the remaining records.",
  pageTabLinkChanged: "The view or relation changed.",
  pageTabLinkFailed: "Could not add the record. Reopen this tab\u2019s menu to try again.",
  pageTabLinkOnly: "Only the link to this page will be added.",
  pageTabLinkSets: "Link to this page and set these values on the selected records:",
  migrationPutOff: "Moving the prototype bases is put off until Obsidian finishes indexing: it continues at the next start.",
  linkResolverStuck: "Obsidian has stopped resolving links (a failure inside Obsidian): renames will not update links, and moving the prototype bases waits. Restart Obsidian.",
  deleteProgress: "Moving \xAB{name}\xBB to the trash: {done} of {total}",
  cleanStray: "Belongs to no base: {path}",
  strayBaseRemoved: "Base \xAB{name}\xBB was deleted: the empty file Obsidian made for the link is removed.",
  // Mass edits, row deletion, defaults, base lock (audit spec → build, «data and actions»).
  massRenameProgress: "Renaming \xAB{from}\xBB to \xAB{to}\xBB: {done} of {total} rows",
  massDeleteProgress: "Removing \xAB{name}\xBB: {done} of {total} rows",
  propDeleted: {
    one: "Property \xAB{name}\xBB deleted with its values in {count} row",
    other: "Property \xAB{name}\xBB deleted with its values in {count} rows"
  },
  editProperty: "Edit property",
  deleteProperty: "Delete property",
  duplicateProperty: "Duplicate property",
  insertLeft: "Insert left",
  insertRight: "Insert right",
  freezeUpTo: "Freeze up to column",
  unfreezeColumns: "Unfreeze columns",
  massDuplicateProgress: "Copying \xAB{field}\xBB: {done} of {total}",
  massDuplicated: {
    one: "\xAB{field}\xBB copied with {count} value",
    other: "\xAB{field}\xBB copied with {count} values"
  },
  deletePropTitle: "Delete property \xAB{name}\xBB?",
  deletePropText: {
    one: "The property and its values in {count} row will be deleted from the base. This cannot be undone.",
    other: "The property and its values in {count} rows will be deleted from the base. This cannot be undone."
  },
  deletePropShown: "It also leaves the base \xAB{base}\xBB, where it shows as \xAB{field}\xBB.",
  deletePropButton: "Delete for good",
  massMergeProgress: "Merging \xAB{from}\xBB into \xAB{to}\xBB: {done} of {total} rows",
  massTypeProgress: "Changing the type of \xAB{field}\xBB: {done} of {total} rows",
  massTagsProgress: "Moving \xAB{field}\xBB into tags: {done} of {total} rows",
  templatesFor: "Templates for \xAB{base}\xBB",
  templatesButton: "Templates",
  newTemplate: "New template",
  templateDefault: "Default",
  templateSetDefault: "Set as default",
  templateEdit: "Edit",
  templateDuplicate: "Duplicate",
  templateDelete: "Delete",
  templateRepeat: "Repeat\u2026",
  templateCopyName: "{name} 2",
  templateBanner: "You are editing a template of \xAB{base}\xBB \u2014 changes save by themselves",
  templateNoRepeat: "Does not repeat",
  cadenceTitle: "Repeat",
  cadenceEvery: "Every",
  cadenceDays: "days",
  cadenceWeeks: "weeks",
  cadenceMonths: "months",
  cadenceYears: "years",
  cadenceMonthDay: "On day",
  cadenceLastDay: "Last day",
  cadenceAt: "At",
  cadenceMidnight: "around midnight",
  cadenceFrom: "Starting",
  cadenceUntil: "Ending",
  cadenceNever: "never",
  cadenceCancel: "Stop repeating",
  cadenceNext: "Next: {when}",
  cadenceEnded: "The series has ended",
  cadenceDatePlaceholder: "YYYY-MM-DD",
  cadenceTimePlaceholder: "HH:MM",
  massRepeatProgress: "Moving \xAB{field}\xBB into templates: {done} of {total} rows",
  massLabelsProgress: "Moving tags into \xAB{field}\xBB: {done} of {total} rows",
  optionSets: "Option groups",
  noOptionSets: "No groups: the options are one list",
  newOptionSet: "New group",
  optionSetOne: "Only one of the group",
  optionSetOneDesc: "A second option picked from the group replaces the first",
  optionSet: "Group",
  optionSetNone: "No group",
  deleteOptionSet: "Delete group",
  optionNameTaken: "An option named \u201C{name}\u201D already exists",
  optionSetTaken: "There is a group \xAB{name}\xBB already",
  massUndoProgress: "Undoing: {done} of {total} rows",
  massRenamed: {
    one: "\xAB{from}\xBB renamed to \xAB{to}\xBB in {count} row",
    other: "\xAB{from}\xBB renamed to \xAB{to}\xBB in {count} rows"
  },
  massDeleted: { one: "\xAB{name}\xBB removed from {count} row", other: "\xAB{name}\xBB removed from {count} rows" },
  massMerged: {
    one: "\xAB{from}\xBB merged into \xAB{to}\xBB in {count} row",
    other: "\xAB{from}\xBB merged into \xAB{to}\xBB in {count} rows"
  },
  massRetyped: {
    one: "Type of \xAB{field}\xBB changed, {count} value converted",
    other: "Type of \xAB{field}\xBB changed, {count} values converted"
  },
  massToTags: {
    one: "\xAB{field}\xBB moved into tags in {count} row",
    other: "\xAB{field}\xBB moved into tags in {count} rows"
  },
  massFromTags: {
    one: "Tags became the field \xAB{field}\xBB in {count} row",
    other: "Tags became the field \xAB{field}\xBB in {count} rows"
  },
  massToTemplates: {
    one: "\xAB{field}\xBB became a repeating template in {count} row",
    other: "\xAB{field}\xBB became repeating templates in {count} rows"
  },
  repeatNotMoved: {
    one: "{count} row of \xAB{base}\xBB has a repeat that could not be moved to templates: {rows}. Its value stays in the \xAB{field}\xBB field: open the base \xAB{base}\xBB, find the row by the \xAB{field}\xBB column and set its repeat on a template (\xABNew \u02C5\xBB \u2192 the template \u2192 \xABRepeat\xBB).",
    other: "{count} rows of \xAB{base}\xBB have a repeat that could not be moved to templates: {rows}. Their values stay in the \xAB{field}\xBB field: open the base \xAB{base}\xBB, find the rows by the \xAB{field}\xBB column and set their repeat on a template (\xABNew \u02C5\xBB \u2192 the template \u2192 \xABRepeat\xBB)."
  },
  massUndone: { one: "Undone in {count} row", other: "Undone in {count} rows" },
  massRedone: { one: "Redone in {count} row", other: "Redone in {count} rows" },
  massRedoProgress: "Redoing: {done} of {total} rows",
  propDeletedNoUndo: "Deleting the property \xAB{name}\xBB cannot be undone",
  massSkipped: {
    one: "{count} row changed since, left as it is",
    other: "{count} rows changed since, left as they are"
  },
  massFailed: {
    one: "{count} row was not written: see the console",
    other: "{count} rows were not written: see the console"
  },
  optionRenameConflict: "The field or a row using this option changed. Resolve the conflict and try again.",
  massBusy: "Another mass edit is running: wait for it to finish.",
  fieldDefault: "Default value",
  defaultToday: "Today",
  defaultChecked: "Checked",
  deleteRowsTitle: { one: "Delete {count} row?", other: "Delete {count} rows?" },
  deleteRowsText: {
    one: "The row goes with its files and comments.",
    other: "The rows go with their files and comments."
  },
  deleteRowsButton: "Delete",
  rowsDeleted: { one: "{count} row deleted", other: "{count} rows deleted" },
  rowsRestored: { one: "{count} row restored", other: "{count} rows restored" },
  rowsNotRestored: {
    one: "{count} row could not be restored: its place is taken or it is gone",
    other: "{count} rows could not be restored: their place is taken or they are gone"
  },
  rowDeleteFailed: "The row was not deleted: {error}",
  lockBase: "Lock base",
  unlockBase: "Unlock base",
  structureLockedNotice: "Base settings are protected. You can still edit data.",
  baseLockedNotice: "The base is locked against edits. Unlock it in the base menu.",
  baseLockedMark: "Base locked",
  tplTaskCount: "Task count",
  cardTaskCount: { one: "{count} task", other: "{count} tasks" },
  undoFailed: "Could not undo: {error}",
  nothingToUndo: "Nothing to undo in the bases",
  nothingToRedo: "Nothing to redo in the bases",
  rowsMoved: { one: "{count} row moved to \xAB{base}\xBB", other: "{count} rows moved to \xAB{base}\xBB" },
  rowsNotMoved: {
    one: "{count} row not moved: see the console",
    other: "{count} rows not moved: see the console"
  },
  moveToPlaceholder: "Move to a base\u2026",
  moveToEmpty: "No other base",
  moveTo: "Move to\u2026",
  openRowButton: "Open",
  rowsChosen: { one: "{count} chosen", other: "{count} chosen" },
  /** Obsidian's count of a base's results, in the search row and the toolbar: its Russian has no plural forms. */
  resultCount: { one: "{count} result", other: "{count} results" },
  editPropertyOfAll: "Edit property",
  clearChoice: "Clear the choice (Esc)",
  sortedNoReorder: "The view is sorted: its sort sets the order. Remove the sort to order rows by hand.",
  rowDropSortTitle: "Remove sorting and move?",
  rowDropSortBody: "Rows will return to their manual order. Sorting will be removed only from this view:",
  rowDropSortApply: "Remove and move",
  rowDropSortLocked: "Sorting sets the order. The settings of this view are locked.",
  rowDropChanged: "The view or rows changed. Start the move again.",
  rowDropContext: "You can\u2019t set a manual position here: row positions are determined by the hierarchy.",
  showAllValues: "Show all values",
  mobileViews: "Views",
  manageView: "Manage view",
  mobileActions: "Actions",
  mobileResults: "Results",
  resultsLimit: "Limit the number of results",
  resultsLimitExample: "For example, 10",
  resultsShowAll: "Show all",
  resultsShowAllCount: "Show all ({count})",
  resultsCopy: "Copy to clipboard",
  mobileRowSelection: "Select rows",
  mobileCreate: "Create",
  mobileDone: "Done",
  rowDropSortFirst: "Remove sorting first",
  rowDropSortFirstBody: "To change the row order, remove sorting in Settings. The drop position is kept while this view stays open.",
  rowDropSortOpen: "Open sorting",
  rowDropMoveTitle: "Move row?",
  rowDropMoveTitleMany: "Move {count} rows?",
  rowDropMoveBody: "Undo restores the previous position. Sorting stays off.",
  rowDropMoveApply: "Move",
  rowDropMoved: "Row order changed.",
  rowDropSortStillOn: "Sorting is still on. Rows were not moved.",
  rowDropSortNotSaved: "Sorting is still saving",
  rowDropSortRetryBody: "Rows have not moved. Check again after sorting is saved.",
  rowDropSortRetry: "Check again",
  rowDropBefore: "Before {row}",
  rowDropAfter: "After {row}",
  rowDropInto: "Move to group {group}",
  rowDropRecovered: "The remaining changes from the failed move were restored.",
  rowDropPartial: "The move could not be saved or fully taken back. Undo can retry restoring the remaining changes.",
  chooseAllRows: "Choose all rows",
  chooseRow: "Choose the row (Shift \u2014 the range)",
  dragRowTip: "Drag to move; click for the menu",
  editRowButton: "Edit",
  listDensity: "Density",
  listHoverReveal: "Expand properties on hover",
  densityCompact: "Compact",
  densityMedium: "Medium",
  densitySpacious: "Spacious",
  deleteChosen: "Delete",
  findStatus: "Find a status",
  noStatusFound: "No such status",
  wordYes: "yes",
  wordNo: "no",
  /** A checked box as a spreadsheet writes it in a CSV (Excel writes «TRUE», in Russian «ИСТИНА»). */
  wordTrue: "true",
  // Copies before the module rewrites data by itself, «Restore from a copy» (data safety before the move from Notion).
  backupTags: "\xABTags\xBB become \xABLabels\xBB in \xAB{base}\xBB",
  backupRepeat: "\xABRepeat\xBB becomes templates in \xAB{base}\xBB",
  backupPeople: "People from the options of people fields",
  backupCreated: "Creation date of \xAB{base}\xBB",
  backupCopy: "Copied base folder \xAB{folder}\xBB gets its own id",
  backupDeleteProperty: "Property \xAB{name}\xBB deleted in \xAB{base}\xBB",
  backupFailed: "Buba changed nothing ({label}): the copy of the data before the change was not written. {error}",
  restoreCommand: "Restore bases data from a copy",
  restorePick: "Choose the copy to restore from",
  restoreNone: "No copies yet. Buba makes one before it changes the data of the bases by itself and before \xABDelete property\xBB.",
  restoreItemNote: "changed: {changed}, made: {created}, gone: {removed}",
  restoreUnfinished: "interrupted, files kept: {kept}",
  restoreTitle: "Restore the files as they were on {time}?",
  restoreText: "Files the change touched, written back: {write}; files the change made, to the trash: {trash}. Buba first copies them as they are now, so this can be restored too.",
  restoreLater: {
    one: "{count} file was changed after the change: it is left as it is.",
    other: "{count} files were changed after the change: they are left as they are."
  },
  restoreBlind: "This copy was made by an earlier Buba or its change was interrupted: edits made in these files since then are replaced too.",
  restoreNothingLater: {
    one: "Nothing to restore: the {count} file the change touched was changed after it and is left as it is: {names}",
    other: "Nothing to restore: the {count} files the change touched were changed after it and are left as they are: {names}"
  },
  restoreDoneLater: {
    one: "Left as it is, changed after the change: {names}.",
    other: "Left as they are, changed after the change: {names}."
  },
  restoreMore: { one: "\u2026and {count} more", other: "\u2026and {count} more" },
  restoreFolders: "Folders: {folders}.",
  restoreRefusedNote: "not restored: it names files outside the bases data",
  restoreRefused: "This copy is not restored: it names files outside the bases data or in Obsidian\u2019s settings ({paths}). Buba does not touch them.",
  restoreButton: "Restore",
  restoreDone: "Restored from the copy. Files written back: {written}; moved back to their place: {moved}; to the trash: {trashed}.",
  restoreMoved: {
    one: "{count} file the change moved goes back to its place.",
    other: "{count} files the change moved go back to their place."
  },
  restoreNothing: "Nothing to restore: the files are as in the copy.",
  restoreFailed: "Restore stopped: {error}",
  restorePartial: {
    one: "{count} row was edited after the change: the properties the change touched and nobody changed since are restored in it, the rest stays.",
    other: "{count} rows were edited after the change: the properties the change touched and nobody changed since are restored in them, the rest stays."
  },
  restorePartialItem: "{name} \u2014 partly restored",
  restoreArrived: {
    one: "{count} file was added in these folders while the change ran (by a person or by Sync): it is left as it is.",
    other: "{count} files were added in these folders while the change ran (by a person or by Sync): they are left as they are."
  },
  restoreArrivedItem: "{name} \u2014 added while the change ran, left",
  restoreBaseKept: {
    one: "{count} base the change made stays, with its fields and view: it holds rows or files added since: {names}.",
    other: "{count} bases the change made stay, with their fields and views: they hold rows or files added since: {names}."
  },
  restoreArrivedLeft: {
    one: "Left as it is, added while the change ran: {names}.",
    other: "Left as they are, added while the change ran: {names}."
  },
  restoreDonePartly: {
    one: "Partly restored, edited after the change: {names}.",
    other: "Partly restored, edited after the change: {names}."
  },
  deletePropKept: "Before deleting, Buba copies the base; the command \xABRestore bases data from a copy\xBB brings it back.",
  propDeletedKept: "The copy before the deletion: command \xABRestore bases data from a copy\xBB.",
  newerBaseNotice: "This base is read-only because Buba could not verify that it is safe to edit.",
  newerBaseNoCopy: "Buba could not verify that it is safe to copy the base \xAB{name}\xBB.",
  newerBaseNoCleanup: "Buba could not verify that it is safe to clean up the base \xAB{name}\xBB.",
  newerBaseNoDelete: "Buba could not verify that it is safe to delete the base \xAB{name}\xBB.",
  backupSchedule: "Rows of repeating templates",
  backupRowText: "Page text of \xAB{row}\xBB changed by the agent {role}",
  restoreHoldNote: "This is a change Buba makes by itself. Until Buba is updated, on no device of this vault will Buba change the data of the bases by itself: neither this change, nor its other changes at start, nor the rows of repeating templates in every base.",
  restoreHoldKind: "This is a change Buba makes by itself. Until Buba is updated, on no device of this vault will Buba make by itself: {what}. Its other changes go on.",
  movesHeldKinds: "A change of Buba was restored from a copy on this or another device. Until Buba is updated, it does not make by itself: {what}.",
  holdWhatAll: "any change of the data of the bases, the rows of repeating templates included",
  holdWhatTags: "the move of \xABTags\xBB into \xABLabels\xBB, in every base",
  holdWhatRepeat: "the move of \xABRepeat\xBB into templates, in every base",
  holdWhatPeople: "the move of people from the options of people fields",
  holdWhatCreated: "the repair of the creation date of bases",
  holdWhatCopies: "the repair of base folders copied by hand",
  holdWhatPrototype: "the move of bases from the \xABBuba Bases\xBB prototype",
  holdWhatSchedule: "the rows of repeating templates, in every base",
  movesHeld: "Buba does not change the data of the bases by itself: a copy of such a change was restored on this or another device. The changes go on with the next version of Buba.",
  backupPrototype: "Bases moved from the \xABBuba Bases\xBB prototype"
};
var strings = {
  en,
  ru: {
    typeTitle: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435",
    typeText: "\u0422\u0435\u043A\u0441\u0442",
    typeNumber: "\u0427\u0438\u0441\u043B\u043E",
    typeSelect: "\u0412\u044B\u0431\u043E\u0440",
    typeMulti: "\u041D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432",
    typeDate: "\u0414\u0430\u0442\u0430",
    typeCheckbox: "\u0424\u043B\u0430\u0436\u043E\u043A",
    typeUrl: "\u0421\u0441\u044B\u043B\u043A\u0430",
    typeEmail: "\u041F\u043E\u0447\u0442\u0430",
    typePhone: "\u0422\u0435\u043B\u0435\u0444\u043E\u043D",
    typeFiles: "\u0424\u0430\u0439\u043B\u044B",
    typeRelation: "\u0421\u0432\u044F\u0437\u044C",
    typeFormula: "\u0424\u043E\u0440\u043C\u0443\u043B\u0430",
    formulaHint: "\u0424\u043E\u0440\u043C\u0443\u043B\u0430 \xAB\u0411\u0430\u0437\xBB Obsidian: \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u0444\u0443\u043D\u043A\u0446\u0438\u0438 \u0432\u0440\u043E\u0434\u0435 if() \u0438 now(). Ctrl+Enter \u2014 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C.",
    formulaSave: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",
    formulaFailed: "\u0424\u043E\u0440\u043C\u0443\u043B\u0443 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    typeFile: "\u041E \u0444\u0430\u0439\u043B\u0435",
    colorDefault: "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    colorGray: "\u0421\u0435\u0440\u044B\u0439",
    colorBrown: "\u0413\u043E\u043B\u0443\u0431\u043E\u0439",
    colorOrange: "\u041E\u0440\u0430\u043D\u0436\u0435\u0432\u044B\u0439",
    colorYellow: "\u0416\u0451\u043B\u0442\u044B\u0439",
    colorGreen: "\u0417\u0435\u043B\u0451\u043D\u044B\u0439",
    colorBlue: "\u0421\u0438\u043D\u0438\u0439",
    colorPurple: "\u0424\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u044B\u0439",
    colorPink: "\u0420\u043E\u0437\u043E\u0432\u044B\u0439",
    colorRed: "\u041A\u0440\u0430\u0441\u043D\u044B\u0439",
    meaningDone: "\u0437\u0430\u0432\u0435\u0440\u0448|\u0433\u043E\u0442\u043E\u0432|\u0441\u0434\u0435\u043B\u0430\u043D|\u043E\u043F\u043B\u0430\u0447\u0435\u043D|\u043F\u0440\u0438\u043D\u044F\u0442",
    meaningProgress: "\u0432 \u0440\u0430\u0431\u043E\u0442\u0435|\u0440\u0430\u0431\u043E\u0442\u0430|\u043F\u0440\u043E\u0446\u0435\u0441\u0441|\u0434\u0435\u043B\u0430\u044E|\u0438\u0434\u0451\u0442|\u0438\u0434\u0435\u0442",
    meaningCancelled: "\u043E\u0442\u043C\u0435\u043D|\u043E\u0442\u043A\u0430\u0437",
    meaningWaiting: "\u043F\u0430\u0443\u0437|\u0436\u0434\u0451\u043C|\u0436\u0434\u0435\u043C|\u043E\u0436\u0438\u0434\u0430",
    meaningTodo: "\u043D\u0435 \u043D\u0430\u0447\u0430\u0442|\u043F\u043B\u0430\u043D|\u043D\u043E\u0432\u0430\u044F|\u043D\u043E\u0432\u044B\u0439",
    meaningBacklog: "\u0431\u044D\u043A\u043B\u043E\u0433|\u043A\u043E\u0433\u0434\u0430-\u043D\u0438\u0431\u0443\u0434\u044C|\u043F\u043E\u0442\u043E\u043C",
    typeStatus: "\u0421\u0442\u0430\u0442\u0443\u0441",
    typePriority: "\u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442",
    typeRollup: "\u0421\u0432\u043E\u0434\u043A\u0430",
    statusGroupTodo: "\u041D\u0435 \u043D\u0430\u0447\u0430\u0442\u043E",
    statusGroupProgress: "\u0412 \u0440\u0430\u0431\u043E\u0442\u0435",
    statusGroupDone: "\u0413\u043E\u0442\u043E\u0432\u043E",
    statusNotStarted: "\u041D\u0435 \u043D\u0430\u0447\u0430\u0442\u043E",
    statusInProgress: "\u0412 \u0440\u0430\u0431\u043E\u0442\u0435",
    statusDone: "\u0413\u043E\u0442\u043E\u0432\u043E",
    priorityUrgent: "\u0421\u0440\u043E\u0447\u043D\u044B\u0439",
    priorityHigh: "\u0412\u044B\u0441\u043E\u043A\u0438\u0439",
    priorityMedium: "\u0421\u0440\u0435\u0434\u043D\u0438\u0439",
    priorityLow: "\u041D\u0438\u0437\u043A\u0438\u0439",
    priorityNone: "\u0411\u0435\u0437 \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442\u0430",
    formatPlain: "\u0427\u0438\u0441\u043B\u043E",
    formatPercent: "\u041F\u0440\u043E\u0446\u0435\u043D\u0442\u044B",
    summarySum: "\u0421\u0443\u043C\u043C\u0430",
    summaryAverage: "\u0421\u0440\u0435\u0434\u043D\u0435\u0435",
    summaryMin: "\u041C\u0438\u043D\u0438\u043C\u0443\u043C",
    summaryMax: "\u041C\u0430\u043A\u0441\u0438\u043C\u0443\u043C",
    summaryFilled: "\u0417\u0430\u043F\u043E\u043B\u043D\u0435\u043D\u043E",
    summaryEmpty: "\u041F\u0443\u0441\u0442\u043E",
    summaryUnique: "\u0420\u0430\u0437\u043D\u044B\u0445",
    summaryNone: "\u041D\u0435\u0442",
    summaryMedian: "\u041C\u0435\u0434\u0438\u0430\u043D\u0430",
    summaryRange: "\u0420\u0430\u0437\u043C\u0430\u0445",
    summaryDateRange: "\u0414\u0438\u0430\u043F\u0430\u0437\u043E\u043D \u0434\u0430\u0442",
    summaryChecked: "\u041E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    summaryUnchecked: "\u041D\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    summaryPercentUnchecked: "\u041F\u0440\u043E\u0446\u0435\u043D\u0442 \u043D\u0435\u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043D\u044B\u0445",
    summaryPercentFilled: "\u041F\u0440\u043E\u0446\u0435\u043D\u0442 \u0437\u0430\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u044B\u0445",
    summaryPercentEmpty: "\u041F\u0440\u043E\u0446\u0435\u043D\u0442 \u043F\u0443\u0441\u0442\u044B\u0445",
    summaryDays: { one: "{count} \u0434\u0435\u043D\u044C", few: "{count} \u0434\u043D\u044F", many: "{count} \u0434\u043D\u0435\u0439", other: "{count} \u0434\u043D\u044F" },
    summaryHours: { one: "{count} \u0447\u0430\u0441", few: "{count} \u0447\u0430\u0441\u0430", many: "{count} \u0447\u0430\u0441\u043E\u0432", other: "{count} \u0447\u0430\u0441\u0430" },
    summaryHint: "\u0418\u0442\u043E\u0433",
    layoutTable: "\u0422\u0430\u0431\u043B\u0438\u0446\u0430",
    layoutBoard: "\u0414\u043E\u0441\u043A\u0430",
    layoutList: "\u0421\u043F\u0438\u0441\u043E\u043A",
    defaultViewName: "\u0412\u0441\u0435 \u0441\u0442\u0440\u043E\u043A\u0438",
    newView: "\u041D\u043E\u0432\u044B\u0439 \u0432\u0438\u0434",
    moreViews: "\u0412\u0441\u0435 \u0432\u0438\u0434\u044B",
    newViewNumbered: "\u041D\u043E\u0432\u044B\u0439 \u0432\u0438\u0434 {n}",
    newProperty: "\u041D\u043E\u0432\u043E\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    propertyNamePlaceholder: "\u0418\u043C\u044F \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    newPropertyNumbered: "\u041D\u043E\u0432\u043E\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E {n}",
    untitled: "\u0411\u0435\u0437 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F",
    viewSettings: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0432\u0438\u0434\u0430",
    newRow: "\u041D\u043E\u0432\u0430\u044F",
    newRowButton: "\u041D\u043E\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430",
    addViewFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0438\u0434: {error}",
    newRowFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443: {error}",
    appendIndexUnavailable: "Obsidian \u0435\u0449\u0451 \u043D\u0435 \u043F\u0440\u043E\u0438\u043D\u0434\u0435\u043A\u0441\u0438\u0440\u043E\u0432\u0430\u043B \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u0441\u0442\u0440\u043E\u043A. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435, \u043A\u043E\u0433\u0434\u0430 \u0438\u043D\u0434\u0435\u043A\u0441 \u0431\u0443\u0434\u0435\u0442 \u0433\u043E\u0442\u043E\u0432.",
    noAppendRank: "\u0412 \u0440\u0443\u0447\u043D\u043E\u043C \u043F\u043E\u0440\u044F\u0434\u043A\u0435 \u043D\u0435\u0442 \u043C\u0435\u0441\u0442\u0430 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0439 \u0441\u0442\u0440\u043E\u043A\u0438. \u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u0435 \u0435\u0451 \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435.",
    duplicateFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0434\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443: {error}",
    rowDuplicated: "\u041A\u043E\u043F\u0438\u044F \u0441\u043E\u0437\u0434\u0430\u043D\u0430",
    rowComment: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    open: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C",
    openContactLink: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443",
    editAddress: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0430\u0434\u0440\u0435\u0441",
    editPhoneNumber: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u043E\u043C\u0435\u0440",
    openAsPage: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435\u0439",
    deleteRow: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443 \u0438 \u0435\u0451 \u0444\u0430\u0439\u043B\u044B",
    rowDeleted: "\u0421\u0442\u0440\u043E\u043A\u0430 \xAB{title}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u0430",
    noValue: "\u0411\u0435\u0437 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    emptyTable: "\u0421\u0442\u0440\u043E\u043A \u043D\u0435\u0442.",
    emptyRows: "\u0421\u0442\u0440\u043E\u043A \u043D\u0435\u0442. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041D\u043E\u0432\u0430\u044F\xBB, \u0447\u0442\u043E\u0431\u044B \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C.",
    withoutValue: "\u0411\u0435\u0437 \xAB{name}\xBB",
    dateToday: "\u0421\u0435\u0433\u043E\u0434\u043D\u044F",
    dateTomorrow: "\u0417\u0430\u0432\u0442\u0440\u0430",
    dateYesterday: "\u0412\u0447\u0435\u0440\u0430",
    dateInDays: {
      one: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u0435\u043D\u044C",
      few: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u043D\u044F",
      many: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u043D\u0435\u0439",
      other: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u043D\u044F"
    },
    dateDaysAgo: {
      one: "{count} \u0434\u0435\u043D\u044C \u043D\u0430\u0437\u0430\u0434",
      few: "{count} \u0434\u043D\u044F \u043D\u0430\u0437\u0430\u0434",
      many: "{count} \u0434\u043D\u0435\u0439 \u043D\u0430\u0437\u0430\u0434",
      other: "{count} \u0434\u043D\u044F \u043D\u0430\u0437\u0430\u0434"
    },
    dateNextWeek: "\u041D\u0430 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0439 \u043D\u0435\u0434\u0435\u043B\u0435",
    dateLastWeek: "\u041D\u0430 \u043F\u0440\u043E\u0448\u043B\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435",
    dateFormatLabel: "\u0424\u043E\u0440\u043C\u0430\u0442 \u0434\u0430\u0442\u044B",
    timeFormatLabel: "\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0438",
    highlightNearDates: "\u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u0441\u0435\u0433\u043E\u0434\u043D\u044F \u0438 \u0437\u0430\u0432\u0442\u0440\u0430",
    dateStyleDefault: "\u041A\u0430\u043A \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u0411\u0443\u0431\u044B",
    dateStyleRelative: "\u041E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F",
    dateStyleLong: "\u041F\u043E\u043B\u043D\u0430\u044F \u0434\u0430\u0442\u0430",
    dateStyleNumeric: "\u0414\u0435\u043D\u044C.\u041C\u0435\u0441\u044F\u0446.\u0413\u043E\u0434",
    dateStyleShort: "\u0414\u0435\u043D\u044C \u0438 \u043C\u0435\u0441\u044F\u0446",
    dateStyleIso: "\u0413\u043E\u0434-\u041C\u0435\u0441\u044F\u0446-\u0414\u0435\u043D\u044C",
    timeStyleDefault: "\u041A\u0430\u043A \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u0411\u0443\u0431\u044B",
    timeStyle24: "24 \u0447\u0430\u0441\u0430",
    timeStyle12: "12 \u0447\u0430\u0441\u043E\u0432",
    timeStyleHidden: "\u041D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C",
    needNumber: "\u041D\u0443\u0436\u043D\u043E \u0447\u0438\u0441\u043B\u043E \u2014 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E",
    valueTooLarge: "\u0427\u0438\u0441\u043B\u043E \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0435, \u0447\u0442\u043E\u0431\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0435\u0433\u043E \u0442\u043E\u0447\u043D\u043E, \u2014 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E",
    valueCut: "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0434\u043B\u0438\u043D\u043D\u043E \u2014 \u043A\u043E\u043D\u0435\u0446 \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D",
    ambiguousNumber: "\u0427\u0438\u0441\u043B\u043E \u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u0434\u0432\u043E\u044F\u043A\u043E (\u0437\u0430\u043F\u044F\u0442\u0430\u044F \u0438\u043B\u0438 \u0442\u043E\u0447\u043A\u0430 \u2014 \u0440\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u044C \u0442\u044B\u0441\u044F\u0447 \u0438\u043B\u0438 \u0434\u0440\u043E\u0431\u043D\u043E\u0439 \u0447\u0430\u0441\u0442\u0438) \u2014 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E. \u041D\u0430\u0431\u0435\u0440\u0438\u0442\u0435 \u0431\u0435\u0437 \u0440\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u0435\u0439 \u0442\u044B\u0441\u044F\u0447 \u0438\u043B\u0438 \u0447\u0435\u0440\u0435\u0437 \u043F\u0440\u043E\u0431\u0435\u043B, \u0434\u0440\u043E\u0431\u043D\u0443\u044E \u0447\u0430\u0441\u0442\u044C \u2014 \u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E.",
    findOrCreateOption: "\u041D\u0430\u0439\u0442\u0438 \u0438\u043B\u0438 \u0441\u043E\u0437\u0434\u0430\u0442\u044C",
    chooseOptions: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B",
    chooseOption: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442",
    createOption: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C",
    deleteOption: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442",
    color: "\u0426\u0432\u0435\u0442",
    relatedBase: "\u0421\u0432\u044F\u0437\u0430\u043D\u043E \u0441 \u0431\u0430\u0437\u043E\u0439",
    noOtherBases: "\u0414\u0440\u0443\u0433\u0438\u0445 \u0431\u0430\u0437 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442",
    // Проверка владельца 30.10, блок E: выбор базы, подзадачи, вставка и оглавление страницы.
    findBase: "\u041D\u0430\u0439\u0442\u0438 \u0431\u0430\u0437\u0443\u2026",
    noBasesFound: "\u0411\u0430\u0437\u044B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B",
    insText: "\u0422\u0435\u043A\u0441\u0442",
    insH1: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A 1",
    insH2: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A 2",
    insH3: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A 3",
    insBullet: "\u041C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A",
    insNumber: "\u041D\u0443\u043C\u0435\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A",
    insTodo: "\u0421\u043F\u0438\u0441\u043E\u043A \u0437\u0430\u0434\u0430\u0447",
    insQuote: "\u0426\u0438\u0442\u0430\u0442\u0430",
    insCallout: "\u0412\u044B\u043D\u043E\u0441\u043A\u0430",
    insTable: "\u0422\u0430\u0431\u043B\u0438\u0446\u0430",
    insDivider: "\u0420\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u044C",
    insCode: "\u0411\u043B\u043E\u043A \u043A\u043E\u0434\u0430",
    insMermaid: "\u0414\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0430 Mermaid",
    mermaidCopy: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0443",
    mermaidEdit: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0443",
    mermaidOpen: "\u0420\u0430\u0437\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0443",
    mermaidDelete: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0443",
    mermaidAmbiguous: "\u0427\u0442\u043E\u0431\u044B \u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439, \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442 \u0440\u044F\u0434\u043E\u043C \u0441 \u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u043E\u0439.",
    insDiagramIdea: "\u0418\u0434\u0435\u044F",
    insDiagramInProgress: "\u0412 \u0440\u0430\u0431\u043E\u0442\u0435",
    insDiagramDone: "\u0413\u043E\u0442\u043E\u0432\u043E",
    insToc: "\u041E\u0433\u043B\u0430\u0432\u043B\u0435\u043D\u0438\u0435",
    insPage: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430",
    insBase: "\u041D\u043E\u0432\u0430\u044F \u0431\u0430\u0437\u0430",
    insBaseView: "\u0412\u0438\u0434 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0431\u0430\u0437\u044B",
    dateEndDate: "\u0414\u0430\u0442\u0430 \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F",
    dateTimePlaceholder: "\u0412\u0440\u0435\u043C\u044F",
    dateStartTime: "\u0412\u0440\u0435\u043C\u044F \u043D\u0430\u0447\u0430\u043B\u0430",
    dateEndTime: "\u0412\u0440\u0435\u043C\u044F \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F",
    dateClearTime: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u0432\u0440\u0435\u043C\u044F",
    dateClearStartTime: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u043D\u0430\u0447\u0430\u043B\u0430",
    dateClearEndTime: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u043A\u043E\u043D\u0446\u0430",
    dateTimeChooseDay: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0435\u043D\u044C, \u0447\u0442\u043E\u0431\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0432\u0440\u0435\u043C\u044F.",
    dateRangeChanged: "\u0414\u0438\u0430\u043F\u0430\u0437\u043E\u043D \u0438\u043B\u0438 \u0435\u0433\u043E \u043F\u043E\u043B\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C. \u0422\u0435\u043A\u0443\u0449\u0438\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B.",
    dateEndProp: "{name} \u2014 \u043A\u043E\u043D\u0435\u0446",
    insWordsPage: "\u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \u043F\u043E\u0434\u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430",
    insWordsBase: "\u0431\u0430\u0437\u0430 \u0442\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u043E\u0432\u0430\u044F",
    insWordsBaseView: "\u0432\u0438\u0434 \u0431\u0430\u0437\u0430 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0430\u044F \u0441\u0432\u044F\u0437\u0430\u043D\u043D\u0430\u044F",
    insWordsText: "\u0442\u0435\u043A\u0441\u0442 \u0430\u0431\u0437\u0430\u0446",
    insWordsH1: "\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    insWordsH2: "\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    insWordsH3: "\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    insWordsBullet: "\u0441\u043F\u0438\u0441\u043E\u043A \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439",
    insWordsNumber: "\u0441\u043F\u0438\u0441\u043E\u043A \u043D\u0443\u043C\u0435\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439",
    insWordsTodo: "\u0437\u0430\u0434\u0430\u0447\u0438 \u0447\u0435\u043A\u043B\u0438\u0441\u0442 \u0444\u043B\u0430\u0436\u043E\u043A",
    insWordsQuote: "\u0446\u0438\u0442\u0430\u0442\u0430",
    insWordsCallout: "\u0432\u044B\u043D\u043E\u0441\u043A\u0430 \u0437\u0430\u043C\u0435\u0442\u043A\u0430",
    insWordsTable: "\u0442\u0430\u0431\u043B\u0438\u0446\u0430",
    insWordsDivider: "\u0440\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u044C \u043B\u0438\u043D\u0438\u044F",
    insWordsCode: "\u043A\u043E\u0434 \u0431\u043B\u043E\u043A",
    insWordsMermaid: "\u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0430 \u0441\u0445\u0435\u043C\u0430 \u043C\u0435\u0440\u043C\u0435\u0439\u0434",
    insWordsToc: "\u043E\u0433\u043B\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435",
    menuFormatting: "\u0424\u043E\u0440\u043C\u0430\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435",
    menuParagraph: "\u0410\u0431\u0437\u0430\u0446",
    menuInsert: "\u0412\u0441\u0442\u0430\u0432\u043A\u0430",
    slashMove: "\u0432\u044B\u0431\u0440\u0430\u0442\u044C",
    slashInsert: "\u0432\u0441\u0442\u0430\u0432\u0438\u0442\u044C",
    slashClose: "\u0437\u0430\u043A\u0440\u044B\u0442\u044C",
    pickBaseForView: "\u041A\u0430\u043A\u0443\u044E \u0431\u0430\u0437\u0443 \u043F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0437\u0434\u0435\u0441\u044C\u2026",
    pickView: "\u041A\u0430\u043A\u043E\u0439 \u0432\u0438\u0434\u2026",
    insertPlaceChanged: "\u0418\u0441\u0445\u043E\u0434\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E \u0432\u0441\u0442\u0430\u0432\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u043E\u0441\u044C.",
    insertFailed: "\u041D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E: {error}",
    tocEmpty: "\u0417\u0434\u0435\u0441\u044C \u0431\u0443\u0434\u0443\u0442 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B.",
    tocTitle: "\u041E\u0433\u043B\u0430\u0432\u043B\u0435\u043D\u0438\u0435",
    newSubitem: "\u041D\u043E\u0432\u0430\u044F \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430",
    fillProperty: "\u0417\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    subitemsCount: {
      one: "{count} \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430",
      few: "{count} \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438",
      many: "{count} \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447",
      other: "{count} \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438"
    },
    subitemsSettings: "\u041F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438",
    subShow: "\u041F\u043E\u043A\u0430\u0437 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447",
    subitemsScope: "\u0414\u043B\u044F \u0442\u0430\u0431\u043B\u0438\u0446 \u0438 \u0441\u043F\u0438\u0441\u043A\u043E\u0432 \u044D\u0442\u043E\u0439 \u0431\u0430\u0437\u044B",
    subitemsBoardScope: "\u0414\u043B\u044F \u044D\u0442\u043E\u0439 \u0434\u043E\u0441\u043A\u0438",
    subBoardCardHint: "\u041D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0435\u0433\u043E \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F \u043F\u0435\u0440\u0435\u0447\u0438\u0441\u043B\u0435\u043D\u044B \u0435\u0433\u043E \u043D\u0435\u043F\u043E\u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438.",
    subFlatParentsHint: "\u0423 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0445 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0435\u0439 \u0432\u0438\u0434\u043D\u043E \u0447\u0438\u0441\u043B\u043E \u043D\u0435\u043F\u043E\u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447.",
    subFlatAllHint: "\u041F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0438 \u0438 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E.",
    subFlatSubsHint: "\u0412\u0438\u0434\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438.",
    subExampleChild: "\u041F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430 {n}",
    subShowNested: "\u0412\u043B\u043E\u0436\u0435\u043D\u043D\u043E",
    subShowFlat: "\u041F\u043B\u043E\u0441\u043A\u0438\u043C \u0441\u043F\u0438\u0441\u043A\u043E\u043C",
    subShowOff: "\u041D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438",
    subShowNestedHint: "\u041F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438 \u043F\u043E\u0434 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0435\u043C, \u0437\u0430 \u0441\u0442\u0440\u0435\u043B\u043A\u043E\u0439; \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u2014 \u0432\u043D\u0443\u0442\u0440\u0438 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F.",
    subShowFlatHint: "\u041A\u0430\u0436\u0434\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u0441\u0430\u043C\u0430 \u043F\u043E \u0441\u0435\u0431\u0435 \u0438 \u0441\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442\u0441\u044F \u0441\u043E \u0432\u0441\u0435\u043C\u0438; \u0443 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F \u2014 \u0447\u0438\u0441\u043B\u043E \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447.",
    subShowOffHint: "\u0412\u0441\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u2014 \u0441\u0442\u0440\u043E\u043A\u0438 \u0432\u0435\u0440\u0445\u043D\u0435\u0433\u043E \u0443\u0440\u043E\u0432\u043D\u044F.",
    subInclude: "\u0424\u0438\u043B\u044C\u0442\u0440 \u043F\u0440\u0438\u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u043A",
    subIncParents: "\u0422\u043E\u043B\u044C\u043A\u043E \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F\u043C",
    subIncAll: "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044F\u043C \u0438 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430\u043C",
    subIncSubs: "\u0422\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430\u043C",
    subIncParentsHint: "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u0438, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043F\u043E\u0434 \u0444\u0438\u043B\u044C\u0442\u0440, \u0441\u043E \u0432\u0441\u0435\u043C\u0438 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430\u043C\u0438; \u043D\u0435\u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438 \u2014 \u0441\u0435\u0440\u044B\u043C.",
    subIncAllHint: "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u0438 \u0438 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043F\u043E\u0434 \u0444\u0438\u043B\u044C\u0442\u0440; \u043D\u0435\u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0439 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044C \u2014 \u0441\u0435\u0440\u044B\u043C.",
    subIncSubsHint: "\u0422\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043F\u043E\u0434 \u0444\u0438\u043B\u044C\u0442\u0440, \u043F\u043E\u0434 \u0441\u0435\u0440\u044B\u043C\u0438 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F\u043C\u0438.",
    subTurnOff: "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438 \u0434\u043B\u044F \u0431\u0430\u0437\u044B",
    subTurnOffHint: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0438 \u0441\u0432\u044F\u0437\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F.",
    subitemsCycle: "\u041D\u0435\u043B\u044C\u0437\u044F \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C \u0432 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438 \u0441\u0430\u043C\u043E\u0439 \u0441\u0435\u0431\u0435 \u0438\u043B\u0438 \u0441\u0432\u043E\u0435\u043C\u0443 \u043F\u043E\u0442\u043E\u043C\u043A\u0443.",
    milestoneChangeRefused: "\u0421\u0445\u0435\u043C\u0430 \u043C\u0430\u0439\u043B\u0441\u0442\u043E\u0443\u043D\u043E\u0432 \u043D\u0435 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0435\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u044D\u0442\u043E \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435.",
    subitemsParentUnavailable: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u0440\u0435\u0436\u043D\u0435\u0435 \u043F\u043E\u043B\u0435 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F: \u043E\u043D\u043E \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0438\u043B\u0438 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E.",
    subitemsParentHintUnreadable: "\u042D\u0442\u0430 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0442\u0435\u043A\u0443\u0449\u0435\u0439 \u0432\u0435\u0440\u0441\u0438\u0435\u0439 \u0411\u0443\u0431\u044B.",
    pickerCustomize: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u043C\u044B\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    pickerShown: "\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u043F\u0440\u0438 \u0432\u044B\u0431\u043E\u0440\u0435",
    pickerHidden: "\u0421\u043A\u0440\u044B\u0442\u044B \u043F\u0440\u0438 \u0432\u044B\u0431\u043E\u0440\u0435",
    pickerFilterHere: "\u041A\u0430\u043A\u0438\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0442\u044C",
    pageShowSubpage: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u043E\u0439",
    pageShowInline: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u043E\u0439",
    openBase: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0431\u0430\u0437\u0443",
    findIn: "\u041D\u0430\u0439\u0442\u0438 \u0432 \xAB{base}\xBB",
    chosen: "\u0412\u044B\u0431\u0440\u0430\u043D\u043E",
    addMore: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0435\u0449\u0451",
    baseRows: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0431\u0430\u0437\u044B",
    createIn: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \xAB{title}\xBB \u0432 \xAB{base}\xBB",
    noFiles: "\u0424\u0430\u0439\u043B\u043E\u0432 \u043D\u0435\u0442. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0441\u044E\u0434\u0430.",
    download: "\u0421\u043A\u0430\u0447\u0430\u0442\u044C",
    showInFolder: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432 \u043F\u0430\u043F\u043A\u0435",
    delete: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    downloadAll: "\u0421\u043A\u0430\u0447\u0430\u0442\u044C \u0432\u0441\u0451",
    addFile: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B \u0438\u043B\u0438 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443",
    uploadFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C: {error}",
    addFileFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B: {error}",
    whereToSave: "\u041A\u0443\u0434\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0444\u0430\u0439\u043B\u044B",
    filesSaved: {
      one: "\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D {count} \u0444\u0430\u0439\u043B",
      few: "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E {count} \u0444\u0430\u0439\u043B\u0430",
      many: "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E {count} \u0444\u0430\u0439\u043B\u043E\u0432",
      other: "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E {count} \u0444\u0430\u0439\u043B\u0430"
    },
    filesSaveFailed: "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E {saved} \u0438\u0437 {total} \u0444\u0430\u0439\u043B\u043E\u0432. {error}",
    layout: "\u0420\u0430\u0441\u043A\u043B\u0430\u0434\u043A\u0430",
    propertyVisibility: "\u0412\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432",
    desktopPropertyVisibility: "\u0412\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432 \u043D\u0430 \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435",
    phonePropertyVisibility: "\u0412\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432 \u043D\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0435",
    phoneFields: "\u041F\u043E\u043B\u044F \u043D\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0435",
    beforeListTitleHint: "\u041F\u0435\u0440\u0435\u0434 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435\u043C \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441, \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 \u0438 ID",
    beforePhoneListTitleHint: "\u041F\u0435\u0440\u0435\u0434 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435\u043C \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441 \u0438 \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442",
    copyDesktopProperties: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441 \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0430",
    filter: "\u0424\u0438\u043B\u044C\u0442\u0440",
    sort: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430",
    group: "\u0413\u0440\u0443\u043F\u043F\u0430",
    subgroups: "\u041F\u043E\u0434\u0433\u0440\u0443\u043F\u043F\u044B",
    none: "\u041D\u0435\u0442",
    cardCover: "\u041E\u0431\u043B\u043E\u0436\u043A\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
    boardColumns: "\u041A\u043E\u043B\u043E\u043D\u043A\u0438 \u0434\u043E\u0441\u043A\u0438",
    colorColumns: "\u0426\u0432\u0435\u0442 \u043A\u043E\u043B\u043E\u043D\u043E\u043A",
    data: "\u0414\u0430\u043D\u043D\u044B\u0435",
    properties: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    rowsFolder: "\u041F\u0430\u043F\u043A\u0430 \u0441\u0442\u0440\u043E\u043A",
    shown: "\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u044B",
    hidden: "\u0421\u043A\u0440\u044B\u0442\u044B",
    ascending: "\u041F\u043E \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u0430\u043D\u0438\u044E",
    descending: "\u041F\u043E \u0443\u0431\u044B\u0432\u0430\u043D\u0438\u044E",
    addSort: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443",
    sortBy: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E",
    property: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    icon: "\u0417\u043D\u0430\u0447\u043E\u043A",
    type: "\u0422\u0438\u043F",
    fieldType: "\u0422\u0438\u043F \u043F\u043E\u043B\u044F",
    relatedTo: "\u0421\u0432\u044F\u0437\u0430\u043D\u043E \u0441",
    notChosen: "\u041D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E",
    numberFormat: "\u0424\u043E\u0440\u043C\u0430\u0442 \u0447\u0438\u0441\u043B\u0430",
    formatCurrencies: "\u0412\u0430\u043B\u044E\u0442\u044B",
    decimals: "\u0417\u043D\u0430\u043A\u043E\u0432 \u043F\u043E\u0441\u043B\u0435 \u0437\u0430\u043F\u044F\u0442\u043E\u0439",
    decimalsAsTyped: "\u041A\u0430\u043A \u0432\u0432\u0435\u0434\u0435\u043D\u043E",
    options: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B",
    option: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442",
    addOption: "+ \u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442",
    sortAsc: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u0430\u043D\u0438\u044E",
    sortDesc: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E \u0443\u0431\u044B\u0432\u0430\u043D\u0438\u044E",
    groupByField: "\u0413\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E \u044D\u0442\u043E\u043C\u0443 \u043F\u043E\u043B\u044E",
    makeCover: "\u0421\u0434\u0435\u043B\u0430\u0442\u044C \u043E\u0431\u043B\u043E\u0436\u043A\u043E\u0439 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A",
    hideInView: "\u0421\u043A\u0440\u044B\u0442\u044C \u0432 \u044D\u0442\u043E\u043C \u0432\u0438\u0434\u0435",
    propertyKey: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0432 \u0437\u0430\u043C\u0435\u0442\u043A\u0430\u0445: {key}",
    addIcon: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A",
    empty: "\u041F\u0443\u0441\u0442\u043E",
    writeSomething: "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0447\u0442\u043E-\u043D\u0438\u0431\u0443\u0434\u044C\u2026",
    more: "\u0415\u0449\u0451",
    exportCsv: "\u042D\u043A\u0441\u043F\u043E\u0440\u0442 \u0432 CSV",
    exportCsvFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u0433\u0440\u0443\u0437\u0438\u0442\u044C \xAB{file}\xBB",
    iconsTab: "\u0417\u043D\u0430\u0447\u043A\u0438",
    removeIcon: "\u0423\u0431\u0440\u0430\u0442\u044C",
    noColor: "\u0411\u0435\u0437 \u0446\u0432\u0435\u0442\u0430",
    customColor: "\u0421\u0432\u043E\u0439 \u0446\u0432\u0435\u0442\u2026",
    iconColor: "\u0426\u0432\u0435\u0442 \u0437\u043D\u0430\u0447\u043A\u0430",
    search: "\u041F\u043E\u0438\u0441\u043A\u2026",
    nothingFound: "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E",
    clearSearch: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043F\u043E\u0438\u0441\u043A",
    createNamed: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \xAB{name}\xBB",
    iconWordsHome: "\u0434\u043E\u043C|\u0436\u0438\u043B\u044C|\u043A\u0432\u0430\u0440\u0442\u0438\u0440|\u0437\u0434\u0430\u043D\u0438",
    iconWordsCalendar: "\u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440|\u0434\u0430\u0442\u0430|\u0434\u0430\u0442\u0443|\u0441\u0440\u043E\u043A|\u0434\u0435\u043D\u044C|\u0434\u043D\u0438|\u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D",
    iconWordsTask: "\u0437\u0430\u0434\u0430\u0447|\u0434\u0435\u043B\u043E|\u0434\u0435\u043B\u0430|\u0441\u0434\u0435\u043B\u0430\u0442|\u0433\u0430\u043B\u043E\u0447\u043A|\u0433\u043E\u0442\u043E\u0432\u043E|\u0447\u0435\u043A",
    iconWordsProject: "\u043F\u0440\u043E\u0435\u043A\u0442|\u043F\u043B\u0430\u043D|\u0434\u043E\u0441\u043A",
    iconWordsFolder: "\u043F\u0430\u043F\u043A|\u043A\u0430\u0442\u0430\u043B\u043E\u0433|\u0430\u0440\u0445\u0438\u0432",
    iconWordsFile: "\u0444\u0430\u0439\u043B|\u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442|\u0437\u0430\u043C\u0435\u0442\u043A|\u0441\u0442\u0440\u0430\u043D\u0438\u0446|\u0442\u0435\u043A\u0441\u0442",
    iconWordsMoney: "\u0434\u0435\u043D\u044C\u0433|\u0434\u0435\u043D\u0435\u0436|\u0440\u0443\u0431\u043B|\u043E\u043F\u043B\u0430\u0442|\u0446\u0435\u043D|\u0431\u044E\u0434\u0436\u0435\u0442|\u0441\u0447\u0451\u0442|\u0441\u0447\u0435\u0442|\u0444\u0438\u043D\u0430\u043D\u0441|\u043F\u043B\u0430\u0442|\u0441\u0442\u043E\u0438\u043C\u043E\u0441\u0442|\u043A\u043E\u0448\u0435\u043B",
    iconWordsPerson: "\u0447\u0435\u043B\u043E\u0432\u0435\u043A|\u043B\u044E\u0434\u0438|\u043B\u044E\u0434\u0435\u0439|\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442|\u043A\u043E\u043D\u0442\u0430\u043A\u0442|\u043A\u043B\u0438\u0435\u043D\u0442|\u0441\u043E\u0442\u0440\u0443\u0434\u043D|\u043A\u043E\u043C\u0430\u043D\u0434|\u043F\u043E\u0434\u0440\u044F\u0434\u0447",
    iconWordsStar: "\u0437\u0432\u0435\u0437\u0434|\u0437\u0432\u0451\u0437\u0434|\u0438\u0437\u0431\u0440\u0430\u043D|\u0432\u0430\u0436\u043D",
    iconWordsFlag: "\u0444\u043B\u0430\u0433|\u0444\u043B\u0430\u0436\u043E\u043A|\u043E\u0442\u043C\u0435\u0442|\u043C\u0435\u0442\u043A|\u0437\u0430\u043A\u043B\u0430\u0434\u043A",
    iconWordsMail: "\u043F\u043E\u0447\u0442|\u043F\u0438\u0441\u044C\u043C|\u0432\u0445\u043E\u0434\u044F\u0449",
    iconWordsPhone: "\u0442\u0435\u043B\u0435\u0444\u043E\u043D|\u0437\u0432\u043E\u043D|\u043C\u043E\u0431\u0438\u043B",
    iconWordsTime: "\u0432\u0440\u0435\u043C|\u0447\u0430\u0441|\u0442\u0430\u0439\u043C\u0435\u0440|\u0431\u0443\u0434\u0438\u043B\u044C\u043D",
    iconWordsImage: "\u043A\u0430\u0440\u0442\u0438\u043D|\u0438\u0437\u043E\u0431\u0440\u0430\u0436|\u0444\u043E\u0442\u043E|\u0440\u0438\u0441\u0443\u043D",
    iconWordsVideo: "\u0432\u0438\u0434\u0435\u043E|\u0444\u0438\u043B\u044C\u043C|\u043A\u0438\u043D\u043E",
    iconWordsMusic: "\u043C\u0443\u0437\u044B\u043A|\u0437\u0432\u0443\u043A|\u0430\u0443\u0434\u0438\u043E|\u043F\u0435\u0441\u043D",
    iconWordsSettings: "\u043D\u0430\u0441\u0442\u0440\u043E\u0439|\u0448\u0435\u0441\u0442\u0435\u0440|\u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440",
    iconWordsSearch: "\u043F\u043E\u0438\u0441\u043A|\u043D\u0430\u0439\u0442\u0438|\u043B\u0443\u043F\u0430",
    iconWordsHeart: "\u0441\u0435\u0440\u0434\u0446|\u043B\u044E\u0431\u043E\u0432|\u043B\u0430\u0439\u043A|\u043D\u0440\u0430\u0432",
    iconWordsWarning: "\u0432\u043D\u0438\u043C\u0430\u043D\u0438|\u043F\u0440\u0435\u0434\u0443\u043F\u0440|\u043E\u0448\u0438\u0431\u043A|\u043E\u043F\u0430\u0441\u043D|\u0442\u0440\u0435\u0432\u043E\u0433",
    iconWordsIdea: "\u0438\u0434\u0435|\u043B\u0430\u043C\u043F\u043E\u0447",
    iconWordsLink: "\u0441\u0441\u044B\u043B\u043A|\u0441\u0432\u044F\u0437",
    iconWordsPlace: "\u043C\u0435\u0441\u0442\u043E|\u043A\u0430\u0440\u0442|\u0430\u0434\u0440\u0435\u0441|\u0433\u043E\u0440\u043E\u0434|\u043B\u043E\u043A\u0430\u0446",
    iconWordsShop: "\u043C\u0430\u0433\u0430\u0437\u0438\u043D|\u043F\u043E\u043A\u0443\u043F|\u0437\u0430\u043A\u0430\u0437|\u0442\u043E\u0432\u0430\u0440|\u043F\u0440\u043E\u0434\u0430\u0436",
    iconWordsBox: "\u043A\u043E\u0440\u043E\u0431|\u044F\u0449\u0438\u043A|\u043F\u043E\u0441\u044B\u043B\u043A|\u0434\u043E\u0441\u0442\u0430\u0432\u043A|\u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442|\u0441\u043A\u043B\u0430\u0434",
    iconWordsBook: "\u043A\u043D\u0438\u0433|\u0431\u0438\u0431\u043B\u0438\u043E\u0442|\u0443\u0447\u0435\u0431|\u043E\u0431\u0443\u0447\u0435\u043D|\u0448\u043A\u043E\u043B",
    iconWordsChat: "\u0447\u0430\u0442|\u0441\u043E\u043E\u0431\u0449|\u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440|\u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440|\u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A",
    iconWordsLock: "\u0437\u0430\u043C\u043E\u043A|\u043F\u0430\u0440\u043E\u043B|\u0431\u0435\u0437\u043E\u043F\u0430\u0441|\u043A\u043B\u044E\u0447|\u0437\u0430\u0449\u0438\u0442",
    iconWordsCar: "\u043C\u0430\u0448\u0438\u043D|\u0430\u0432\u0442\u043E|\u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442",
    iconWordsFood: "\u0435\u0434\u0430|\u0435\u0434\u044B|\u043A\u0443\u0445\u043D|\u043A\u043E\u0444\u0435|\u0440\u0435\u0441\u0442\u043E\u0440|\u0433\u043E\u0442\u043E\u0432\u043A",
    iconWordsWork: "\u0440\u0430\u0431\u043E\u0442|\u043E\u0444\u0438\u0441|\u0431\u0438\u0437\u043D\u0435\u0441|\u043A\u043E\u043C\u043F\u0430\u043D",
    iconWordsTrash: "\u043A\u043E\u0440\u0437\u0438\u043D|\u0443\u0434\u0430\u043B|\u043C\u0443\u0441\u043E\u0440",
    iconWordsChart: "\u0433\u0440\u0430\u0444\u0438\u043A|\u0434\u0438\u0430\u0433\u0440\u0430\u043C|\u0430\u043D\u0430\u043B\u0438\u0442|\u0441\u0442\u0430\u0442\u0438\u0441\u0442|\u043E\u0442\u0447\u0451\u0442|\u043E\u0442\u0447\u0435\u0442",
    iconWordsRepair: "\u0440\u0435\u043C\u043E\u043D\u0442|\u0441\u0442\u0440\u043E\u0439\u043A|\u0441\u0442\u0440\u043E\u0438\u0442|\u0438\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442",
    iconWordsWeather: "\u0441\u043E\u043B\u043D\u0446|\u0441\u0432\u0435\u0442|\u043F\u043E\u0433\u043E\u0434|\u043E\u0431\u043B\u0430\u043A",
    iconWordsGift: "\u043F\u043E\u0434\u0430\u0440|\u043F\u0440\u0430\u0437\u0434\u043D|\u0432\u0435\u0447\u0435\u0440\u0438\u043D",
    iconWordsTravel: "\u043F\u0443\u0442\u0435\u0448\u0435\u0441\u0442\u0432|\u043F\u043E\u0435\u0437\u0434\u043A|\u0441\u0430\u043C\u043E\u043B|\u043E\u0442\u043F\u0443\u0441\u043A|\u0440\u0435\u0439\u0441",
    iconWordsHealth: "\u0437\u0434\u043E\u0440\u043E\u0432|\u0432\u0440\u0430\u0447|\u043B\u0435\u043A\u0430\u0440\u0441\u0442\u0432|\u043C\u0435\u0434\u0438\u0446|\u0441\u043F\u043E\u0440\u0442|\u0431\u043E\u043B\u0435\u0437\u043D",
    iconWordsCat: "\u043A\u043E\u0442|\u043A\u043E\u0448|\u043A\u043E\u0442\u0451\u043D|\u043A\u043E\u0442\u0435\u043D",
    iconWordsDog: "\u0441\u043E\u0431\u0430\u043A|\u043F\u0451\u0441|\u043F\u0435\u0441|\u0449\u0435\u043D",
    iconWordsFish: "\u0440\u044B\u0431",
    iconWordsBird: "\u043F\u0442\u0438\u0446|\u043F\u0435\u0440\u043E",
    iconWordsRabbit: "\u043A\u0440\u043E\u043B\u0438\u043A|\u0437\u0430\u044F\u0446|\u0437\u0430\u0439\u0446",
    iconWordsSquirrel: "\u0431\u0435\u043B\u043A",
    iconWordsTurtle: "\u0447\u0435\u0440\u0435\u043F\u0430\u0445",
    iconWordsRat: "\u043A\u0440\u044B\u0441|\u043C\u044B\u0448",
    iconWordsSnail: "\u0443\u043B\u0438\u0442\u043A",
    iconWordsBug: "\u0436\u0443\u043A|\u043D\u0430\u0441\u0435\u043A\u043E\u043C|\u0447\u0435\u0440\u0432\u044F\u043A|\u0447\u0435\u0440\u0432\u044C",
    iconWordsAnimal: "\u0436\u0438\u0432\u043E\u0442\u043D|\u0437\u0432\u0435\u0440\u044C|\u0437\u0432\u0435\u0440|\u043F\u0438\u0442\u043E\u043C\u0435\u0446|\u043F\u0438\u0442\u043E\u043C\u0446|\u043B\u0430\u043F",
    iconUnknown: "\u0417\u043D\u0430\u0447\u043E\u043A \u043D\u0435 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D: {value}",
    recent: "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435",
    basesOff: "\u0411\u0430\u0437\u0430\u043C \u0411\u0443\u0431\u044B \u043D\u0443\u0436\u0435\u043D \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u044B\u0439 \u043F\u043B\u0430\u0433\u0438\u043D \xAB\u0411\u0430\u0437\u044B \u0434\u0430\u043D\u043D\u044B\u0445\xBB. \u0412\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0435\u0433\u043E \u0432 \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 \u0412\u0441\u0442\u0440\u043E\u0435\u043D\u043D\u044B\u0435 \u043F\u043B\u0430\u0433\u0438\u043D\u044B \u2192 \u0411\u0430\u0437\u044B \u0434\u0430\u043D\u043D\u044B\u0445, \u0437\u0430\u0442\u0435\u043C \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0435 Obsidian.",
    prototypeOn: "\u0411\u0430\u0437\u044B \u0442\u0435\u043F\u0435\u0440\u044C \u0432\u0441\u0442\u0440\u043E\u0435\u043D\u044B \u0432 \u0411\u0443\u0431\u0443 \u0438 \u0437\u0430\u043C\u0435\u043D\u044F\u044E\u0442 \u043F\u043B\u0430\u0433\u0438\u043D \xABBuba Bases\xBB. \u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0435\u0433\u043E: \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 \u0421\u0442\u043E\u0440\u043E\u043D\u043D\u0438\u0435 \u043F\u043B\u0430\u0433\u0438\u043D\u044B.",
    migrationStart: "\u041F\u0435\u0440\u0435\u043D\u043E\u0448\u0443 \u0431\u0430\u0437\u044B \u043F\u0440\u043E\u0431\u044B \u0432 \u0411\u0443\u0431\u0443\u2026",
    migrationDone: {
      one: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u0430 {count} \u0431\u0430\u0437\u0430 \u043F\u0440\u043E\u0431\u044B \u0438\u0437 \u043F\u0430\u043F\u043A\u0438 {folders}. \u041F\u0430\u043F\u043A\u0430 \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0430 \u043A\u0430\u043A \u043A\u043E\u043F\u0438\u044F: \u0435\u0451 \u043F\u0440\u0430\u0432\u043A\u0438 \u0432 \u0431\u0430\u0437\u0443 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0430\u044E\u0442.",
      few: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B {count} \u0431\u0430\u0437\u044B \u043F\u0440\u043E\u0431\u044B \u0438\u0437 \u043F\u0430\u043F\u043E\u043A {folders}. \u041F\u0430\u043F\u043A\u0438 \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u043A\u043E\u043F\u0438\u0438: \u0438\u0445 \u043F\u0440\u0430\u0432\u043A\u0438 \u0432 \u0431\u0430\u0437\u044B \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0430\u044E\u0442.",
      many: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E {count} \u0431\u0430\u0437 \u043F\u0440\u043E\u0431\u044B \u0438\u0437 \u043F\u0430\u043F\u043E\u043A {folders}. \u041F\u0430\u043F\u043A\u0438 \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u043A\u043E\u043F\u0438\u0438: \u0438\u0445 \u043F\u0440\u0430\u0432\u043A\u0438 \u0432 \u0431\u0430\u0437\u044B \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0430\u044E\u0442.",
      other: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E {count} \u0431\u0430\u0437\u044B \u043F\u0440\u043E\u0431\u044B \u0438\u0437 \u043F\u0430\u043F\u043E\u043A {folders}. \u041F\u0430\u043F\u043A\u0438 \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u043A\u043E\u043F\u0438\u0438: \u0438\u0445 \u043F\u0440\u0430\u0432\u043A\u0438 \u0432 \u0431\u0430\u0437\u044B \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0430\u044E\u0442."
    },
    migrationFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u0431\u0430\u0437\u044B \u043F\u0440\u043E\u0431\u044B: {error}",
    moduleOff: "\u0411\u0430\u0437\u044B \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u044B \u0432 \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 Buba.",
    settingBasesGroup: "\u0411\u0430\u0437\u044B",
    settingBases: "\u0411\u0430\u0437\u044B \u043A\u0430\u043A \u0432 Notion",
    settingBasesDesc: "\u0422\u0438\u043F\u044B \u043F\u043E\u043B\u0435\u0439, \u0446\u0432\u0435\u0442\u043D\u044B\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B, \u0441\u0432\u044F\u0437\u0438, \u0444\u0430\u0439\u043B\u044B \u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u0441\u0442\u0440\u043E\u043A \u043F\u043E\u0432\u0435\u0440\u0445 \xAB\u0411\u0430\u0437\xBB Obsidian; \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u043A\u0430 Obsidian.",
    fieldsLimit: "\u0412 \u0431\u0430\u0437\u0435 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 {count} \u043F\u043E\u043B\u0435\u0439. \u0423\u0434\u0430\u043B\u0438\u0442\u0435 \u043F\u043E\u043B\u0435, \u0447\u0442\u043E\u0431\u044B \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043D\u043E\u0432\u043E\u0435.",
    optionsLimit: "\u0412 \u043F\u043E\u043B\u0435 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 {count} \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432. \u0423\u0434\u0430\u043B\u0438\u0442\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442, \u0447\u0442\u043E\u0431\u044B \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043D\u043E\u0432\u044B\u0439.",
    rowsLimit: "\u0412 \u044D\u0442\u043E\u0439 \u0431\u0430\u0437\u0435 {count} \u0441\u0442\u0440\u043E\u043A \u2014 \u0431\u043E\u043B\u044C\u0448\u0435 {limit}, \u0441 \u043A\u043E\u0442\u043E\u0440\u044B\u043C\u0438 \u0411\u0443\u0431\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u0430. \u0412\u0441\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435, \u043D\u043E \u0432\u0438\u0434\u044B \u043C\u043E\u0433\u0443\u0442 \u0442\u043E\u0440\u043C\u043E\u0437\u0438\u0442\u044C.",
    fileTooBig: "\u041D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u2014 \u0431\u043E\u043B\u044C\u0448\u0435 {size} \u041C\u0411: {names}. \u041F\u0440\u0435\u0434\u0435\u043B \u2014 \u0432 \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 Buba \u2192 \u0411\u0430\u0437\u044B.",
    tooManyFiles: {
      one: "\u041D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D {count} \u0444\u0430\u0439\u043B, \u0437\u0430 \u0440\u0430\u0437 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 50 \u0444\u0430\u0439\u043B\u043E\u0432: {names}",
      few: "\u041D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u044B {count} \u0444\u0430\u0439\u043B\u0430, \u0437\u0430 \u0440\u0430\u0437 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 50 \u0444\u0430\u0439\u043B\u043E\u0432: {names}",
      many: "\u041D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E {count} \u0444\u0430\u0439\u043B\u043E\u0432, \u0437\u0430 \u0440\u0430\u0437 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 50 \u0444\u0430\u0439\u043B\u043E\u0432: {names}",
      other: "\u041D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E {count} \u0444\u0430\u0439\u043B\u0430, \u0437\u0430 \u0440\u0430\u0437 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 50 \u0444\u0430\u0439\u043B\u043E\u0432: {names}"
    },
    settingDecimalSign: "\u0414\u0435\u0441\u044F\u0442\u0438\u0447\u043D\u044B\u0439 \u0437\u043D\u0430\u043A",
    settingDecimalSignDesc: "\u0427\u0435\u043C \u043E\u0442\u0434\u0435\u043B\u044F\u0435\u0442\u0441\u044F \u0434\u0440\u043E\u0431\u043D\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u0443 \u0432\u0441\u0435\u0445 \u0447\u0438\u0441\u0435\u043B \u0431\u0430\u0437 \u2014 \u0438 \u0432 \u044F\u0447\u0435\u0439\u043A\u0435, \u0438 \u043F\u0440\u0438 \u043F\u0440\u0430\u0432\u043A\u0435.",
    settingGroupSign: "\u0420\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u044C \u0442\u044B\u0441\u044F\u0447",
    settingGroupSignDesc: "\u041C\u0435\u0436\u0434\u0443 \u0442\u044B\u0441\u044F\u0447\u0430\u043C\u0438 \u0443 \u0432\u0441\u0435\u0445 \u0447\u0438\u0441\u0435\u043B \u0431\u0430\u0437: 1 500 000, 1,500,000 \u0438\u043B\u0438 1500000.",
    signAuto: "\u041A\u0430\u043A \u0432 \u044F\u0437\u044B\u043A\u0435 \u0411\u0443\u0431\u044B",
    decimalComma: "\u0417\u0430\u043F\u044F\u0442\u0430\u044F \u2014 7,5",
    decimalPoint: "\u0422\u043E\u0447\u043A\u0430 \u2014 7.5",
    groupSpace: "\u041F\u0440\u043E\u0431\u0435\u043B \u2014 1 500",
    groupComma: "\u0417\u0430\u043F\u044F\u0442\u0430\u044F \u2014 1,500",
    groupPoint: "\u0422\u043E\u0447\u043A\u0430 \u2014 1.500",
    groupNone: "\u0411\u0435\u0437 \u0440\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435\u043B\u044F \u2014 1500",
    settingFileLimit: "\u0421\u0430\u043C\u044B\u0439 \u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0444\u0430\u0439\u043B \u0432 \u0431\u0430\u0437\u0435",
    settingFileLimitDesc: "\u0424\u0430\u0439\u043B\u044B \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F \u0432 \u043F\u043E\u043B\u0435 \xAB\u0424\u0430\u0439\u043B\u044B\xBB: Obsidian Sync Standard \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u0438\u0442 \u0444\u0430\u0439\u043B\u044B \u0434\u043E 5 \u041C\u0411, \u0430 Sync Plus \u2014 \u0434\u043E 200 \u041C\u0411.",
    fileLimitStandard: "5 \u041C\u0411 (Sync Standard)",
    fileLimitPlus: "200 \u041C\u0411 (Sync Plus)",
    viewName: "\u0411\u0430\u0437\u0430 Buba",
    panelTitle: "\u0411\u0430\u0437\u044B",
    panelCommand: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0430\u043D\u0435\u043B\u044C \u0431\u0430\u0437",
    boardNeedsProperty: "\u0414\u043E\u0441\u043A\u0435 \u043D\u0443\u0436\u043D\u043E \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0434\u043B\u044F \u043A\u043E\u043B\u043E\u043D\u043E\u043A. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0435\u0433\u043E: \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0432\u0438\u0434\u0430 \u2192 \u041A\u043E\u043B\u043E\u043D\u043A\u0438 \u0434\u043E\u0441\u043A\u0438.",
    cards: "\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
    cardLayout: "\u0412\u0438\u0434 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
    cardCompact: "\u041A\u043E\u043C\u043F\u0430\u043A\u0442\u043D\u0430\u044F",
    cardHeaderFields: "\u0421 \u043F\u043E\u043B\u044F\u043C\u0438 \u0432 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435",
    cardSize: "\u0420\u0430\u0437\u043C\u0435\u0440 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
    showPageIcon: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B",
    wrapText: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441\u0438\u0442\u044C \u0442\u0435\u043A\u0441\u0442",
    checked: "\u041E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    unchecked: "\u041D\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    columnsBy: "\u041A\u043E\u043B\u043E\u043D\u043A\u0438 \u043F\u043E",
    groupBy: "\u0413\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E",
    subgroupBy: "\u041F\u043E\u0434\u0433\u0440\u0443\u043F\u043F\u044B \u043F\u043E",
    groups: "\u0413\u0440\u0443\u043F\u043F\u044B",
    hideEmptyGroups: "\u0421\u043A\u0440\u044B\u0442\u044C \u043F\u0443\u0441\u0442\u044B\u0435 \u0433\u0440\u0443\u043F\u043F\u044B",
    hideGroup: "\u0421\u043A\u0440\u044B\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443",
    showGroup: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443",
    pinGroup: "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443",
    unpinGroup: "\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443",
    groupActions: "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0441 \u0433\u0440\u0443\u043F\u043F\u043E\u0439",
    shownInView: "\u0412\u0438\u0434\u043D\u044B \u0432 \u0432\u0438\u0434\u0435",
    beforeListTitle: "\u041F\u0435\u0440\u0435\u0434 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435\u043C",
    moveShownProperty: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \xAB{name}\xBB \u043A\u043B\u0430\u0432\u0438\u0448\u0430\u043C\u0438 \u2191 \u0438 \u2193",
    hiddenInView: "\u0421\u043A\u0440\u044B\u0442\u044B \u0432 \u0432\u0438\u0434\u0435",
    hideAll: "\u0421\u043A\u0440\u044B\u0442\u044C \u0432\u0441\u0435",
    hideProperty: "\u0421\u043A\u0440\u044B\u0442\u044C",
    showProperty: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C",
    titleAlwaysShown: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0432\u0438\u0434\u043D\u043E \u0432\u0441\u0435\u0433\u0434\u0430",
    dragToMove: "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u0432\u0438\u0442\u044C",
    removeSort: "\u0423\u0431\u0440\u0430\u0442\u044C \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443",
    rowIcons: "\u0417\u043D\u0430\u0447\u043A\u0438 \u0441\u0442\u0440\u043E\u043A (\u0432\u0441\u044F \u0431\u0430\u0437\u0430)",
    baseIcon: "\u0417\u043D\u0430\u0447\u043E\u043A \u0431\u0430\u0437\u044B",
    conditionalColor: "\u0423\u0441\u043B\u043E\u0432\u043D\u044B\u0439 \u0446\u0432\u0435\u0442",
    colorRule: "\u041F\u0440\u0430\u0432\u0438\u043B\u043E \u0446\u0432\u0435\u0442\u0430",
    addColorRule: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u0440\u0430\u0432\u0438\u043B\u043E",
    rulesLimit: "\u041D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 {count} \u043F\u0440\u0430\u0432\u0438\u043B",
    noColorRules: "\u0421\u0442\u0440\u043E\u043A\u0430, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0430\u044F \u043F\u043E\u0434 \u043F\u0440\u0430\u0432\u0438\u043B\u043E, \u043F\u043E\u0434\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044F: \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0444\u043E\u043D\u043E\u043C, \u043A\u0430\u043A \u0432 Notion, \u0438\u043B\u0438 \u043F\u043E\u043B\u043E\u0441\u043E\u0439 \u0441\u043B\u0435\u0432\u0430. \u041F\u0440\u0430\u0432\u0438\u043B \u043F\u043E\u043A\u0430 \u043D\u0435\u0442.",
    ruleNoValue: "\u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435",
    firstRuleWins: "\u0421\u0442\u0440\u043E\u043A\u0430, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0430\u044F \u043F\u043E\u0434 \u043F\u0440\u0430\u0432\u0438\u043B\u043E, \u043F\u043E\u0434\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044F: \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0444\u043E\u043D\u043E\u043C, \u043A\u0430\u043A \u0432 Notion, \u0438\u043B\u0438 \u043F\u043E\u043B\u043E\u0441\u043E\u0439 \u0441\u043B\u0435\u0432\u0430. \u0414\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u043F\u0435\u0440\u0432\u043E\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0435\u0435 \u043F\u0440\u0430\u0432\u0438\u043B\u043E; \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u2014 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u0435\u043C.",
    ruleOperator: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435",
    ruleValue: "\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435",
    ruleTarget: "\u041A\u0440\u0430\u0441\u0438\u0442\u044C",
    ruleBackground: "\u0424\u043E\u043D",
    ruleAccent: "\u041F\u043E\u043B\u043E\u0441\u0443",
    asOption: "\u041A\u0430\u043A \u0443 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u0430",
    deleteRule: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043F\u0440\u0430\u0432\u0438\u043B\u043E",
    exactDate: "\u0422\u043E\u0447\u043D\u0430\u044F \u0434\u0430\u0442\u0430",
    laneLines: "\u041B\u0438\u043D\u0438\u0438 \u043C\u0435\u0436\u0434\u0443 \u043F\u043E\u043B\u043E\u0441\u0430\u043C\u0438",
    opIs: "\u0440\u0430\u0432\u043D\u043E",
    opIsNot: "\u043D\u0435 \u0440\u0430\u0432\u043D\u043E",
    opContains: "\u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442",
    opNotContains: "\u043D\u0435 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442",
    opGt: "\u0431\u043E\u043B\u044C\u0448\u0435",
    opGte: "\u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435",
    opLt: "\u043C\u0435\u043D\u044C\u0448\u0435",
    opLte: "\u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435",
    opBefore: "\u0440\u0430\u043D\u044C\u0448\u0435",
    opAfter: "\u043F\u043E\u0437\u0436\u0435",
    opOnOrBefore: "\u043D\u0435 \u043F\u043E\u0437\u0436\u0435",
    opOnOrAfter: "\u043D\u0435 \u0440\u0430\u043D\u044C\u0448\u0435",
    opChecked: "\u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    opUnchecked: "\u043D\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    opIsEmpty: "\u043F\u0443\u0441\u0442\u043E",
    opIsNotEmpty: "\u043D\u0435 \u043F\u0443\u0441\u0442\u043E",
    opInGroup: "\u0432 \u0433\u0440\u0443\u043F\u043F\u0435",
    opNotInGroup: "\u043D\u0435 \u0432 \u0433\u0440\u0443\u043F\u043F\u0435",
    opThisWeek: "\u043D\u0430 \u044D\u0442\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435",
    opNext7: "\u0432 \u0431\u043B\u0438\u0436\u0430\u0439\u0448\u0438\u0435 7 \u0434\u043D\u0435\u0439",
    opOverdue: "\u043F\u0440\u043E\u0441\u0440\u043E\u0447\u0435\u043D\u043E",
    opStartsWith: "\u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0441",
    opEndsWith: "\u0437\u0430\u043A\u0430\u043D\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u043D\u0430",
    opBetween: "\u043C\u0435\u0436\u0434\u0443",
    opRelative: "\u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u0441\u0435\u0433\u043E\u0434\u043D\u044F",
    filterCurrentView: "\u0422\u0435\u043A\u0443\u0449\u0438\u0439 \u0432\u0438\u0434",
    filterAllViews: "\u0412\u0441\u0435 \u0432\u0438\u0434\u044B",
    filterMode: "\u0420\u0435\u0436\u0438\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439",
    filterMatchAll: "\u0412\u0441\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F",
    filterMatchAny: "\u041B\u044E\u0431\u043E\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u0435",
    filterMatchNone: "\u041D\u0438 \u043E\u0434\u043D\u043E \u0438\u0437 \u0443\u0441\u043B\u043E\u0432\u0438\u0439",
    filterComputedViewOnly: "\u0412\u044B\u0447\u0438\u0441\u043B\u044F\u0435\u043C\u044B\u0435 \u0411\u0443\u0431\u043E\u0439 \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0434\u043B\u044F \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u0432\u0438\u0434\u0430.",
    filterWhere: "\u0413\u0434\u0435",
    filterCount: {
      one: "{count} \u043F\u0440\u0430\u0432\u0438\u043B\u043E \u0444\u0438\u043B\u044C\u0442\u0440\u0430",
      few: "{count} \u043F\u0440\u0430\u0432\u0438\u043B\u0430 \u0444\u0438\u043B\u044C\u0442\u0440\u0430",
      many: "{count} \u043F\u0440\u0430\u0432\u0438\u043B \u0444\u0438\u043B\u044C\u0442\u0440\u0430",
      other: "{count} \u043F\u0440\u0430\u0432\u0438\u043B\u0430 \u0444\u0438\u043B\u044C\u0442\u0440\u0430"
    },
    filterNotSaved: "\u0424\u0438\u043B\u044C\u0442\u0440 \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D: Obsidian \u0435\u0433\u043E \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043E\u043A\u043D\u043E \u0444\u0438\u043B\u044C\u0442\u0440\u0430 Obsidian.",
    viewUndoChanged: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u043B\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0443: \u0432\u0438\u0434 \u0438\u043B\u0438 \u0435\u0433\u043E \u0444\u0430\u0439\u043B \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F.",
    viewSaveBusy: "Obsidian \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442 \u0431\u0430\u0437\u0443. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u043F\u043E\u0441\u043B\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F.",
    conjAnd: "\u0418",
    conjOr: "\u0418\u043B\u0438",
    conjAndHint: "\u0414\u043E\u043B\u0436\u043D\u044B \u0432\u044B\u043F\u043E\u043B\u043D\u044F\u0442\u044C\u0441\u044F \u0432\u0441\u0435 \u043F\u0440\u0430\u0432\u0438\u043B\u0430",
    conjOrHint: "\u0414\u043E\u043B\u0436\u043D\u043E \u0432\u044B\u043F\u043E\u043B\u043D\u044F\u0442\u044C\u0441\u044F \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u043D\u043E \u043F\u0440\u0430\u0432\u0438\u043B\u043E",
    filterEmpty: "\u041F\u0440\u0430\u0432\u0438\u043B \u0444\u0438\u043B\u044C\u0442\u0440\u0430 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442",
    filterEmptyGroup: "\u041F\u0443\u0441\u0442\u0430\u044F \u0433\u0440\u0443\u043F\u043F\u0430: \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043F\u0440\u0430\u0432\u0438\u043B\u043E",
    addFilterRule: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u0440\u0430\u0432\u0438\u043B\u043E",
    addFilterGroup: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443 \u043F\u0440\u0430\u0432\u0438\u043B",
    addFilterGroupHint: "\u0413\u0440\u0443\u043F\u043F\u0430, \u0447\u0442\u043E\u0431\u044B \u0432\u043B\u043E\u0436\u0438\u0442\u044C \u0435\u0449\u0451 \u043F\u0440\u0430\u0432\u0438\u043B\u0430",
    deleteFilter: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0444\u0438\u043B\u044C\u0442\u0440",
    filterObsidianWindow: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0432 \u043E\u043A\u043D\u0435 \u0444\u0438\u043B\u044C\u0442\u0440\u0430 Obsidian",
    filterLimit: "\u041D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 {count} \u043F\u0440\u0430\u0432\u0438\u043B",
    filterRemove: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    filterDuplicate: "\u0414\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    filterToGroup: "\u0421\u0434\u0435\u043B\u0430\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u043E\u0439",
    filterExpression: "\u0412\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u0435, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u043F\u0430\u043D\u0435\u043B\u044C \u043D\u0435 \u0443\u043C\u0435\u0435\u0442 \u043F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u0440\u0430\u0432\u0438\u043B\u043E\u043C: \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u043A\u0430\u043A \u0435\u0441\u0442\u044C",
    filterBlindRaw: "\u042D\u0442\u043E \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0441\u0442\u043E\u0438\u0442 \u0441\u0440\u0435\u0434\u0438 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u0439 \u043C\u043E\u0434\u0443\u043B\u044F \u0438 \u043D\u0435 \u043F\u0440\u0438\u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F: \u0432\u044B\u043D\u0435\u0441\u0438\u0442\u0435 \u0435\u0433\u043E \u0438\u043B\u0438 \u0443\u0434\u0430\u043B\u0438\u0442\u0435",
    filterChoose: "\u0412\u044B\u0431\u0440\u0430\u0442\u044C\u2026",
    filterSearch: "\u041F\u043E\u0438\u0441\u043A\u2026",
    filterSearchProperty: "\u041D\u0430\u0439\u0442\u0438 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E\u2026",
    filterNothing: "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E",
    filterMe: "\u042F",
    filterMeHint: "\u043A\u0430\u043A \u0431\u044B \u043D\u0438 \u0437\u0432\u0430\u043B\u0438 \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430",
    filterUpdatesWithDate: "\u0424\u0438\u043B\u044C\u0442\u0440 \u043E\u0431\u043D\u043E\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0441 \u0442\u0435\u043A\u0443\u0449\u0435\u0439 \u0434\u0430\u0442\u043E\u0439",
    filterApplyPeriod: "\u041F\u0440\u0438\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0435\u0440\u0438\u043E\u0434",
    dateRange: "{from} \u2192 {to}",
    dateStart: "\u041D\u0430\u0447\u0430\u043B\u043E",
    dateEnd: "\u041A\u043E\u043D\u0435\u0446",
    dateTypeHint: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0434\u0430\u0442\u0443 \u0438\u043B\u0438 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435",
    datePrevMonth: "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439 \u043C\u0435\u0441\u044F\u0446",
    dateNextMonth: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043C\u0435\u0441\u044F\u0446",
    monthTitle: "{month} {year}",
    relPastDay: "\u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u0434\u0435\u043D\u044C",
    relPastWeek: "\u043F\u0440\u043E\u0448\u043B\u0430\u044F \u043D\u0435\u0434\u0435\u043B\u044F",
    relPastMonth: "\u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u043C\u0435\u0441\u044F\u0446",
    relPastYear: "\u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u0433\u043E\u0434",
    relNextDay: "\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0434\u0435\u043D\u044C",
    relNextWeek: "\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0430\u044F \u043D\u0435\u0434\u0435\u043B\u044F",
    relNextMonth: "\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043C\u0435\u0441\u044F\u0446",
    relNextYear: "\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0433\u043E\u0434",
    relThisDay: "\u0441\u0435\u0433\u043E\u0434\u043D\u044F",
    relThisWeek: "\u044D\u0442\u0430 \u043D\u0435\u0434\u0435\u043B\u044F",
    relThisMonth: "\u044D\u0442\u043E\u0442 \u043C\u0435\u0441\u044F\u0446",
    relThisYear: "\u044D\u0442\u043E\u0442 \u0433\u043E\u0434",
    relDirPastM: "\u041F\u0440\u043E\u0448\u043B\u044B\u0439",
    relDirPastF: "\u041F\u0440\u043E\u0448\u043B\u0430\u044F",
    relDirNextM: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439",
    relDirNextF: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0430\u044F",
    relDirThisM: "\u042D\u0442\u043E\u0442",
    relDirThisF: "\u042D\u0442\u0430",
    relUnitDay: "\u0434\u0435\u043D\u044C",
    relUnitWeek: "\u043D\u0435\u0434\u0435\u043B\u044F",
    relUnitMonth: "\u043C\u0435\u0441\u044F\u0446",
    relUnitYear: "\u0433\u043E\u0434",
    editView: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0432\u0438\u0434",
    editProperties: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    duplicateView: "\u0414\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u0438\u0434",
    deleteView: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u0438\u0434",
    deleteViewConfirm: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437, \u0447\u0442\u043E\u0431\u044B \u0443\u0434\u0430\u043B\u0438\u0442\u044C",
    moveViewUp: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u0438\u0434 \u0432\u044B\u0448\u0435",
    moveViewDown: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u0438\u0434 \u043D\u0438\u0436\u0435",
    lockView: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0432\u0438\u0434 \u043E\u0442 \u043F\u0440\u0430\u0432\u043A\u0438",
    unlockView: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0432\u0438\u0434 \u0434\u043B\u044F \u043F\u0440\u0430\u0432\u043A\u0438",
    viewReadOnlyNotice: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0432\u0438\u0434\u0430 \u0437\u0434\u0435\u0441\u044C \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0447\u0442\u0435\u043D\u0438\u044F.",
    viewLockedHint: "\u0412\u0438\u0434 \u0437\u0430\u043A\u0440\u044B\u0442: \u0440\u0430\u0441\u043A\u043B\u0430\u0434\u043A\u0430, \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u0444\u0438\u043B\u044C\u0442\u0440\u044B, \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0438 \u0438 \u0433\u0440\u0443\u043F\u043F\u044B \u043D\u0435 \u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F. \u0421\u0442\u0440\u043E\u043A\u0438 \u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043C\u043E\u0436\u043D\u043E.",
    viewLockedNotice: "\u0412\u0438\u0434 \u0437\u0430\u043A\u0440\u044B\u0442 \u043E\u0442 \u043F\u0440\u0430\u0432\u043A\u0438. \u041E\u0442\u043A\u0440\u044B\u0442\u044C \u2014 \u0432 \u043C\u0435\u043D\u044E \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u0432\u0438\u0434\u0430.",
    viewNameTaken: "\u0412\u0438\u0434 \xAB{name}\xBB \u0443\u0436\u0435 \u0435\u0441\u0442\u044C",
    viewRenamedTwice: "\u0414\u0432\u0430 \u0432\u0438\u0434\u0430 \u043D\u0430\u0437\u044B\u0432\u0430\u043B\u0438\u0441\u044C \xAB{name}\xBB, \u0430 Obsidian \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0432\u0438\u0434 \u043F\u043E \u0438\u043C\u0435\u043D\u0438: \u044D\u0442\u043E\u0442 \u0442\u0435\u043F\u0435\u0440\u044C \xAB{next}\xBB",
    outsideFilter: "\u041D\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u043F\u043E\u0434 \u0444\u0438\u043B\u044C\u0442\u0440",
    outsideFilterTip: "\u0424\u0438\u043B\u044C\u0442\u0440 \u0432\u0438\u0434\u0430 \u043D\u0435 \u0431\u0435\u0440\u0451\u0442 \u044D\u0442\u0443 \u0441\u0442\u0440\u043E\u043A\u0443: \u043E\u043D\u0430 \u0432\u0438\u0434\u043D\u0430 \u0437\u0434\u0435\u0441\u044C, \u043F\u043E\u043A\u0430 \u0432\u0438\u0434 \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u043B\u0438 \u0437\u0430\u043D\u043E\u0432\u043E",
    viewNameTwice: "\u0414\u0432\u0430 \u0432\u0438\u0434\u0430 \u043D\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F \xAB{name}\xBB: Obsidian \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0435\u0440\u0432\u044B\u0439. \u041F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u0443\u0439\u0442\u0435 \u043E\u0434\u0438\u043D \u0438\u0437 \u043D\u0438\u0445",
    viewCopy: "{name} \u2014 \u043A\u043E\u043F\u0438\u044F",
    copyLink: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443",
    copyUrl: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0430\u0434\u0440\u0435\u0441 Obsidian",
    linkCopied: "\u0421\u0441\u044B\u043B\u043A\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430",
    copyFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C: {error}",
    moveFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443: {error}",
    commentsCount: {
      one: "{count} \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0439 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439",
      few: "{count} \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F",
      many: "{count} \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0435\u0432",
      other: "{count} \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0433\u043E \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F"
    },
    commentsUnavailable: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B: \u0436\u0443\u0440\u043D\u0430\u043B\u044B Buba \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u043B\u0438\u0441\u044C",
    pageComments: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438",
    pageDiscussions: "\u0412\u0441\u0435 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u044F",
    pageCommentOnText: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    commentLinkGone: "\u042D\u0442\u043E\u0442 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0443\u0434\u0430\u043B\u0451\u043D",
    commentLinkNoFile: "\u0424\u0430\u0439\u043B\u0430 \u044D\u0442\u043E\u0433\u043E \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F \u043D\u0435\u0442 \u0432 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435",
    programNotOpened: "\u041F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B \u0438 \u044F\u0440\u043B\u044B\u043A\u0438 Buba \u043D\u0435 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442: \xAB{name}\xBB \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0432 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435",
    writeFailed: "\xAB{name}\xBB \u0432 \xAB{row}\xBB \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u043B\u043E\u0441\u044C: \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0437\u0430\u043D\u044F\u0442\u0430 \u0438\u043B\u0438 \u0435\u0451 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0435\u043D\u044B. \u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043E\u0441\u0442\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u0435\u0436\u043D\u0438\u043C",
    renameBaseCheckLinks: "\u041F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435 \u0431\u0430\u0437\u044B \u043F\u0440\u0435\u0440\u0432\u0430\u043D\u043E. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0441\u0441\u044B\u043B\u043A\u0438 \u0432 \u044D\u0442\u0438\u0445 \u0437\u0430\u043C\u0435\u0442\u043A\u0430\u0445:\n{paths}",
    saveFailed: "\u041D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u043B\u043E\u0441\u044C: \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0437\u0430\u043D\u044F\u0442\u0430 \u0438\u043B\u0438 \u0435\u0451 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0435\u043D\u044B",
    fileNotBack: "\u0424\u0430\u0439\u043B \u043D\u0435 \u0432\u0435\u0440\u043D\u0443\u0442\u044C: \u043E\u043D \u0443\u0434\u0430\u043B\u0451\u043D \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0451\u043D",
    rowsNotBack: "\u041E\u0442\u043C\u0435\u043D\u044F\u0442\u044C \u043D\u0435\u0447\u0435\u0433\u043E: \u0441\u0442\u0440\u043E\u043A\u0438 \u044D\u0442\u043E\u0433\u043E \u0448\u0430\u0433\u0430 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B",
    fileRemoved: "\u0424\u0430\u0439\u043B \xAB{name}\xBB \u0443\u0431\u0440\u0430\u043D",
    csvImport: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0438\u0437 CSV",
    csvImported: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0430 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0430 \u0438\u0437 \xAB{name}\xBB.",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u044B \u0438\u0437 \xAB{name}\xBB.",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0438\u0437 \xAB{name}\xBB.",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0438\u0437 \xAB{name}\xBB."
    },
    csvSkipped: {
      one: "{count} \u044F\u0447\u0435\u0439\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u043E\u0448\u043B\u0430 \u043A \u0441\u0432\u043E\u0435\u043C\u0443 \u043F\u043E\u043B\u044E \u0438 \u043D\u0435 \u0432\u043E\u0448\u043B\u0430.",
      few: "{count} \u044F\u0447\u0435\u0439\u043A\u0438 \u043D\u0435 \u043F\u043E\u0434\u043E\u0448\u043B\u0438 \u043A \u0441\u0432\u043E\u0438\u043C \u043F\u043E\u043B\u044F\u043C \u0438 \u043D\u0435 \u0432\u043E\u0448\u043B\u0438.",
      many: "{count} \u044F\u0447\u0435\u0435\u043A \u043D\u0435 \u043F\u043E\u0434\u043E\u0448\u043B\u0438 \u043A \u0441\u0432\u043E\u0438\u043C \u043F\u043E\u043B\u044F\u043C \u0438 \u043D\u0435 \u0432\u043E\u0448\u043B\u0438.",
      other: "{count} \u044F\u0447\u0435\u0439\u043A\u0438 \u043D\u0435 \u043F\u043E\u0434\u043E\u0448\u043B\u0438 \u043A \u0441\u0432\u043E\u0438\u043C \u043F\u043E\u043B\u044F\u043C \u0438 \u043D\u0435 \u0432\u043E\u0448\u043B\u0438."
    },
    csvSkippedDateRanges: {
      one: "\u0421\u0440\u0435\u0434\u0438 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043D\u044B\u0445 {count} \u044F\u0447\u0435\u0439\u043A\u0430 \u0441 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u043E\u043C \u0434\u0430\u0442.",
      few: "\u0421\u0440\u0435\u0434\u0438 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043D\u044B\u0445 {count} \u044F\u0447\u0435\u0439\u043A\u0438 \u0441 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u0430\u043C\u0438 \u0434\u0430\u0442.",
      many: "\u0421\u0440\u0435\u0434\u0438 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043D\u044B\u0445 {count} \u044F\u0447\u0435\u0435\u043A \u0441 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u0430\u043C\u0438 \u0434\u0430\u0442.",
      other: "\u0421\u0440\u0435\u0434\u0438 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043D\u044B\u0445 \u044F\u0447\u0435\u0435\u043A {count} \u0441 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u043E\u043C \u0434\u0430\u0442."
    },
    csvEmpty: "\u0412 \xAB{name}\xBB \u043D\u0435\u0442 \u0441\u0442\u0440\u043E\u043A: \u043F\u0435\u0440\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u2014 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u0441\u0442\u043E\u043B\u0431\u0446\u043E\u0432, \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0434\u0443\u0442 \u043F\u043E\u0434 \u043D\u0435\u0439",
    rowRestoreFieldConflict: "\u0421\u0442\u0440\u043E\u043A\u0430 {row} \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430 \u0432 {path}. \u041F\u0435\u0440\u0435\u0434 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435\u043C \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0438 \u0442\u0438\u043F \u043F\u043E\u043B\u044F \xAB{field}\xBB.",
    csvPartial: "\u0418\u043C\u043F\u043E\u0440\u0442 \xAB{name}\xBB \u043F\u0440\u0435\u0440\u0432\u0430\u043D. \u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0441\u0442\u0440\u043E\u043A: {done} \u0438\u0437 {total}. {error}",
    csvUndoKept: "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u043F\u043E\u043B\u044F \u0438 \u043B\u044E\u0434\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C \u0438\u043B\u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u044E\u0442\u0441\u044F: {count}.",
    csvPeopleUnavailable: "\u0421\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A \u043B\u044E\u0434\u0435\u0439 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.",
    csvUndoChanged: "\u0424\u0430\u0439\u043B\u044B \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C, \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0438\u043C\u043F\u043E\u0440\u0442\u0430 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    csvOptionsFull: "\u0412 \u043F\u043E\u043B\u0435 \xAB{field}\xBB \u0434\u043E\u0441\u0442\u0438\u0433\u043D\u0443\u0442 \u043F\u0440\u0435\u0434\u0435\u043B \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432.",
    csvFailed: "\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043B\u0430\u0441\u044C: {error}",
    csvTooBig: "\u0412 \xAB{name}\xBB \u0441\u0442\u0440\u043E\u043A: {count}; \u0437\u0430 \u0440\u0430\u0437 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 {max}. \u0420\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435 \u0442\u0430\u0431\u043B\u0438\u0446\u0443 \u043D\u0430 \u0447\u0430\u0441\u0442\u0438 \u0438 \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0438\u0445 \u043F\u043E \u043E\u0447\u0435\u0440\u0435\u0434\u0438.",
    csvProgress: "\u0414\u043E\u0431\u0430\u0432\u043B\u044F\u044E \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0437 \xAB{name}\xBB: {done} \u0438\u0437 {total}",
    csvColumnsLeft: "\u0421\u0442\u043E\u043B\u0431\u0446\u044B \u043D\u0435 \u0432\u043E\u0448\u043B\u0438: {names}.",
    repeatDoneMany: {
      one: "{count} \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0430\u044F\u0441\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0430: \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0441\u0440\u043E\u043A \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D.",
      few: "{count} \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0435\u0441\u044F \u0437\u0430\u0434\u0430\u0447\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u044B: \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0441\u0440\u043E\u043A\u0438 \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B.",
      many: "{count} \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0445\u0441\u044F \u0437\u0430\u0434\u0430\u0447 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E: \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0441\u0440\u043E\u043A\u0438 \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B.",
      other: "{count} \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0435\u0441\u044F \u0437\u0430\u0434\u0430\u0447\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E: \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0441\u0440\u043E\u043A\u0438 \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B."
    },
    movedFilesNotMoved: "\u0421\u0442\u0440\u043E\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u0430, \u043D\u043E \u0435\u0451 \u0444\u0430\u0439\u043B\u044B \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u0432 \u043F\u0435\u0440\u0432\u043E\u0439 \u0431\u0430\u0437\u0435: \u043F\u0430\u043F\u043A\u0430 \u0431\u044B\u043B\u0430 \u0437\u0430\u043D\u044F\u0442\u0430. Ctrl+Z \u0432\u0435\u0440\u043D\u0451\u0442 \u0441\u0442\u0440\u043E\u043A\u0443 \u043A \u043D\u0438\u043C \u2014 \u0437\u0430\u0442\u0435\u043C \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.",
    movedLinksNotRewritten: "\u0421\u0442\u0440\u043E\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u0430, \u043D\u043E \u0441\u0441\u044B\u043B\u043A\u0438 \u043D\u0430 \u0435\u0451 \u0444\u0430\u0439\u043B\u044B \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u0438\u043B\u0438\u0441\u044C: \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0431\u044B\u043B\u0430 \u0437\u0430\u043D\u044F\u0442\u0430. Ctrl+Z \u0432\u0435\u0440\u043D\u0451\u0442 \u0441\u0442\u0440\u043E\u043A\u0443 \u043E\u0431\u0440\u0430\u0442\u043D\u043E \u2014 \u0437\u0430\u0442\u0435\u043C \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.",
    pageCustomize: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    pageDone: "\u0413\u043E\u0442\u043E\u0432\u043E",
    pageHeading: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    pagePin: "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0432 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435",
    pageUnpin: "\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0438\u0437 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0430",
    pagePinProperty: "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    pageAddProperty: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    pagePrevRow: "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430",
    pageBack: "\u041D\u0430\u0437\u0430\u0434",
    pageForward: "\u0412\u043F\u0435\u0440\u0451\u0434",
    pageClose: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
    pageNextRow: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430",
    pageLabels: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u0441\u0432\u043E\u0439\u0441\u0442\u0432",
    pagePinnedGroup: "\u0417\u0430\u043A\u0440\u0435\u043F\u043B\u0451\u043D\u043D\u044B\u0435",
    pageTabsSection: "\u0412\u043A\u043B\u0430\u0434\u043A\u0438",
    pageOpenHow: "\u041A\u0430\u043A \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0442\u044C",
    pinnedLayout: "\u0417\u0430\u043A\u0440\u0435\u043F\u043B\u0451\u043D\u043D\u044B\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    pinnedLayoutRow: "\u0412 \u043E\u0434\u043D\u0443 \u0441\u0442\u0440\u043E\u043A\u0443",
    pinnedLayoutWrap: "\u0421 \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u043E\u043C",
    pinnedShowLabels: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043F\u043E\u0434\u043F\u0438\u0441\u0438",
    pinnedTagDisplay: "\u041C\u0435\u0442\u043A\u0438",
    pinnedTagsGrouped: "\u0413\u0440\u0443\u043F\u043F\u043E\u0439",
    pinnedTagsIndividual: "\u041F\u043E \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u0438",
    pageStructure: "\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E",
    pageSimple: "\u041F\u0440\u043E\u0441\u0442\u043E\u0435",
    pageTabbed: "\u0412\u043A\u043B\u0430\u0434\u043A\u0438",
    pageContent: "\u0421\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0435",
    pageAddTab: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u043A\u043B\u0430\u0434\u043A\u0443",
    pageTabOffers: "\u0421\u0442\u0440\u043E\u043A\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441\u0441\u044B\u043B\u0430\u044E\u0442\u0441\u044F \u0441\u044E\u0434\u0430",
    pageOtherBase: "\u041B\u044E\u0431\u0430\u044F \u0431\u0430\u0437\u0430",
    pageTabKey: "\u041A\u0430\u043A\u043E\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0441\u0441\u044B\u043B\u0430\u0435\u0442\u0441\u044F \u043D\u0430 \u044D\u0442\u0443 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    pageFindLinkProp: "\u041D\u0430\u0439\u0442\u0438 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E\u2026",
    pageTabRepairHint: "\u0412\u043A\u043B\u0430\u0434\u043A\u0430 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 \u043D\u0435\u0432\u0435\u0440\u043D\u0443\u044E \u0441\u0442\u043E\u0440\u043E\u043D\u0443 \u0441\u0432\u044F\u0437\u0438. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B.",
    pageTabRepairManual: "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0431\u0430\u0437\u0443 \u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435 \u0441\u0432\u044F\u0437\u0438\u2026",
    pageTabRepair: "\u0418\u0441\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0441\u0432\u044F\u0437\u044C \u043D\u0430 \xAB{base} \u2192 {key}\xBB",
    pageNoLinkProps: "\u0412 \u044D\u0442\u043E\u0439 \u0431\u0430\u0437\u0435 \u043D\u0435\u0442 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u043C\u043E\u0436\u0435\u0442 \u0441\u0441\u044B\u043B\u0430\u0442\u044C\u0441\u044F \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    pageTabName: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0432\u043A\u043B\u0430\u0434\u043A\u0438",
    pageDeleteTab: "\u0423\u0431\u0440\u0430\u0442\u044C \u0432\u043A\u043B\u0430\u0434\u043A\u0443",
    pageTabFailed: "\u0412\u043A\u043B\u0430\u0434\u043A\u0430 \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u043B\u0430\u0441\u044C: {error}",
    pageProperties: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    pagePropsCollapsed: "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430",
    pageNoGroup: "\u0411\u0435\u0437 \u0433\u0440\u0443\u043F\u043F\u044B",
    pageHidden: "\u0421\u043A\u0440\u044B\u0442\u044B\u0435",
    pageHide: "\u0421\u043A\u0440\u044B\u0442\u044C \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435",
    pageNewGroup: "\u041D\u043E\u0432\u0430\u044F \u0433\u0440\u0443\u043F\u043F\u0430",
    pageGroupName: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0433\u0440\u0443\u043F\u043F\u044B",
    pageGroupPropertyFailed: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0441\u043E\u0437\u0434\u0430\u043D\u043E. \u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0435\u0433\u043E \u0433\u0440\u0443\u043F\u043F\u0443 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    pageRetryPropertyPlacement: "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0440\u0430\u0437\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \xAB{name}\xBB",
    pagePropertyCreateFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043D\u043E\u0432\u043E\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E.",
    pagePropertyShowFailed: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E. \u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0435\u0433\u043E \u0432 \u0442\u0435\u043A\u0443\u0449\u0435\u0435 \u043F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    pagePropertyTypeFailed: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0441 \u0442\u0438\u043F\u043E\u043C \xAB{type}\xBB. \u0412\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0442\u0438\u043F \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    pageGroupChoice: "{name} ({index} \u0438\u0437 {count})",
    pageDeleteGroup: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443",
    pagePlace: "\u041C\u0435\u0441\u0442\u043E \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435",
    pageDiscussion: "\u041E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B",
    pagePropIcons: "\u0417\u043D\u0430\u0447\u043A\u0438 \u0441\u0432\u043E\u0439\u0441\u0442\u0432",
    pageFullWidth: "\u0412\u043E \u0432\u0441\u044E \u0448\u0438\u0440\u0438\u043D\u0443",
    pageOpenIn: "\u041E\u0442\u043A\u0440\u044B\u0432\u0430\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438",
    otherGroups: {
      one: "\u0414\u0440\u0443\u0433\u0438\u0435 ({count})",
      few: "\u0414\u0440\u0443\u0433\u0438\u0435 ({count})",
      many: "\u0414\u0440\u0443\u0433\u0438\u0435 ({count})",
      other: "\u0414\u0440\u0443\u0433\u0438\u0435 ({count})"
    },
    tooManyGroups: "\u0423 \xAB{name}\xBB \u0440\u0430\u0437\u043D\u044B\u0445 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439: {count}. \u0414\u043E\u0441\u043A\u0430 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u043F\u0435\u0440\u0432\u044B\u0435 {max} \u043A\u043E\u043B\u043E\u043D\u043E\u043A, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u2014 \u0432 \xAB\u0414\u0440\u0443\u0433\u0438\u0435\xBB. \u0414\u043B\u044F \u0434\u043E\u0441\u043A\u0438 \u043B\u0443\u0447\u0448\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB\u0412\u044B\u0431\u043E\u0440\xBB.",
    pagePage: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430",
    openCenter: "\u041E\u043A\u043D\u043E \u043F\u043E \u0446\u0435\u043D\u0442\u0440\u0443",
    openPage: "\u041D\u0430 \u0432\u0441\u044E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    openAsNote: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u0430\u043A \u0437\u0430\u043C\u0435\u0442\u043A\u0443",
    pageAddFiles: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B\u044B",
    pageAddFile: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B",
    pageFileSource: "\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0438\u0437 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u0444\u0430\u0439\u043B\u0430 \xAB{name}\xBB.",
    pageOpenRowsOnly: "\u0423\u0447\u0438\u0442\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0435\u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D\u043D\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438.",
    pageComputed: "\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0432\u044B\u0447\u0438\u0441\u043B\u044F\u0435\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438.",
    pageFormulaSource: "\u0412\u044B\u0447\u0438\u0441\u043B\u044F\u0435\u0442\u0441\u044F \u043F\u043E \u0444\u043E\u0440\u043C\u0443\u043B\u0435 \xAB{name}\xBB.",
    pageCountSource: "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0437\u0430\u043F\u0438\u0441\u0435\u0439 \u043F\u043E \u0441\u0432\u044F\u0437\u0438 \xAB{relation}\xBB. \u041C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u043F\u0440\u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u0438 \u0438\u043B\u0438 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u0438 \u0441\u0432\u044F\u0437\u0438.",
    pageRollupSource: "\xAB{operation}\xBB \u043F\u043E \u043F\u043E\u043B\u044E \xAB{property}\xBB \u0432 \u0437\u0430\u043F\u0438\u0441\u044F\u0445, \u0441\u0432\u044F\u0437\u0430\u043D\u043D\u044B\u0445 \u0447\u0435\u0440\u0435\u0437 \xAB{relation}\xBB.",
    pageRollupOnly: "\u0423\u0447\u0438\u0442\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F: {values}.",
    pageRemoveFile: "\u0423\u0431\u0440\u0430\u0442\u044C \u0444\u0430\u0439\u043B",
    pageSaveFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0432\u0438\u0434 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B: {error}",
    reverseBroken: "\u0421\u0432\u044F\u0437\u044C, \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u044D\u0442\u0430 \u0441\u0442\u043E\u0440\u043E\u043D\u0430, \u0443\u0434\u0430\u043B\u0435\u043D\u0430: \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043F\u043E\u043B\u044F \u0432 \u0435\u0451 \u0431\u0430\u0437\u0435.",
    unlink: "\u0423\u0431\u0440\u0430\u0442\u044C \u0441\u0432\u044F\u0437\u044C",
    removeSelectedValue: "\u0423\u0431\u0440\u0430\u0442\u044C \xAB{name}\xBB",
    linkRow: "\u0421\u0432\u044F\u0437\u0430\u0442\u044C",
    relFilterOn: "\u0422\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044E \u0441\u0432\u044F\u0437\u0438.",
    relFilterOff: "\u0412\u0441\u0435 \u0441\u0442\u0440\u043E\u043A\u0438, \u0443\u0441\u043B\u043E\u0432\u0438\u0435 \u0441\u0432\u044F\u0437\u0438 \u0437\u0434\u0435\u0441\u044C \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E.",
    relFilterApply: "\u041F\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044E",
    relFilterShowAll: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0441\u0435",
    replaceWith: "\u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u0430",
    moreRowsHint: "\u0415\u0449\u0451 {count}: \u0443\u0442\u043E\u0447\u043D\u0438\u0442\u0435 \u043F\u043E\u0438\u0441\u043A",
    noRowsToLink: "\u041D\u0435\u0442 \u0441\u0442\u0440\u043E\u043A \u0434\u043B\u044F \u0441\u0432\u044F\u0437\u0438",
    linkAllShown: "\u0421\u0432\u044F\u0437\u0430\u0442\u044C \u0432\u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u043D\u044B\u0435 ({count})",
    limitOne: "\u041E\u0434\u043D\u0430",
    limitNone: "\u0411\u0435\u0437 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u044F",
    addSubitem: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0443",
    hideSubitems: "\u0421\u043A\u0440\u044B\u0442\u044C \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438",
    showSubitems: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438",
    parentItem: "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C",
    subItems: "\u041F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438",
    subitemsFiltered: "{shown} \u0438\u0437 {total}",
    subitemsReset: "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043F\u043E\u0438\u0441\u043A \u0438 \u0444\u0438\u043B\u044C\u0442\u0440\u044B",
    subitemsPropsHint: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043F\u043E\u043B\u044F, \u0432\u0438\u0434\u0438\u043C\u044B\u0435 \u0440\u044F\u0434\u043E\u043C \u0441 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0435\u0439 \u0432 \u044D\u0442\u043E\u043C \u043E\u043A\u043D\u0435.",
    subitemsFilterHint: "\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0442 \u043F\u043E\u0434 \u0432\u0441\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F.",
    noConditions: "\u0423\u0441\u043B\u043E\u0432\u0438\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442",
    addCondition: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0441\u043B\u043E\u0432\u0438\u0435",
    condition: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435",
    deleteCondition: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443\u0441\u043B\u043E\u0432\u0438\u0435",
    reverseHint: "\u041E\u0431\u0440\u0430\u0442\u043D\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \xAB{field}\xBB \u0438\u0437 \u0431\u0430\u0437\u044B \xAB{base}\xBB: \u0441\u0442\u0440\u043E\u043A\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441\u0441\u044B\u043B\u0430\u044E\u0442\u0441\u044F \u0441\u044E\u0434\u0430. \u041F\u0440\u0430\u0432\u043A\u0430 \u0437\u0434\u0435\u0441\u044C \u043F\u0438\u0448\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0442\u0443\u0434\u0430.",
    relationLimit: "\u041E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0435",
    limitHint: "\u0421 \u043E\u0434\u043D\u043E\u0439 \u0441\u0432\u044F\u0437\u044C\u044E \u043D\u043E\u0432\u044B\u0439 \u0432\u044B\u0431\u043E\u0440 \u0437\u0430\u043C\u0435\u043D\u044F\u0435\u0442 \u043F\u0440\u0435\u0436\u043D\u0438\u0439.",
    twoWay: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432 \xAB{base}\xBB",
    pickerProps: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u0440\u0438 \u0432\u044B\u0431\u043E\u0440\u0435",
    pickerPropsHint: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u0440\u044F\u0434\u043E\u043C \u0441 \u043A\u0430\u0436\u0434\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439 \xAB{base}\xBB \u043F\u0440\u0438 \u0432\u044B\u0431\u043E\u0440\u0435, \u0432 \u044D\u0442\u043E\u043C \u043F\u043E\u0440\u044F\u0434\u043A\u0435.",
    pickerFilter: "\u041A\u0430\u043A\u0438\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0442\u044C",
    pickerFilterHint: "\u041F\u0440\u0438 \u0432\u044B\u0431\u043E\u0440\u0435 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u043E\u043A\u0438 \xAB{base}\xBB, \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043F\u043E\u0434 \u0432\u0441\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F.",
    addOptionTo: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u0432 \xAB{group}\xBB",
    defaultMark: "\u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    statusDefault: "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    statusAsCircle: "\u041A\u0440\u0443\u0436\u043E\u043A",
    statusAsCheckbox: "\u0413\u0430\u043B\u043E\u0447\u043A\u0430",
    statusLook: "\u0412\u0438\u0434",
    showLabel: "\u041F\u043E\u0434\u043F\u0438\u0441\u044C \u0440\u044F\u0434\u043E\u043C \u0441\u043E \u0437\u043D\u0430\u0447\u043A\u043E\u043C",
    peopleOne: "\u041D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 \u043E\u0434\u043D\u043E\u0433\u043E",
    settingPeople: "\u0418\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u0438",
    settingPeopleDesc: "\u041E\u0434\u0438\u043D \u0441\u043F\u0438\u0441\u043E\u043A \u043D\u0430 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435: \u043B\u044E\u0434\u0438 \u0438 \u0430\u0433\u0435\u043D\u0442\u044B \u0434\u043B\u044F \u043F\u043E\u043B\u044F \xAB\u041B\u044E\u0434\u0438\xBB. \u0418\u043D\u0434\u0438\u0432\u0438\u0434\u0443\u0430\u043B\u044C\u043D\u044B\u0435 \u0437\u043D\u0430\u0447\u043A\u0438 \u0432\u0438\u0434\u043D\u044B \u0432 \u0440\u0435\u0436\u0438\u043C\u0435 \xAB\u0417\u043D\u0430\u0447\u043A\u0438\xBB.",
    noPeople: "\u0418\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u0435\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442",
    newPerson: "\u041D\u043E\u0432\u044B\u0439 \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C",
    dropVaultFiles: "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0444\u0430\u0439\u043B\u044B \u0438\u0437 \u044D\u0442\u043E\u0433\u043E \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u0438\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0438\u0445.",
    deletePersonNamed: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \xAB{name}\xBB \u0438\u0437 \u0441\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A\u0430?",
    newPersonNamed: "\u041D\u043E\u0432\u044B\u0439 \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C \xAB{name}\xBB",
    personName: "\u0418\u043C\u044F",
    personKind: "\u041A\u0442\u043E",
    personKindPerson: "\u0427\u0435\u043B\u043E\u0432\u0435\u043A",
    personKindAgent: "\u0410\u0433\u0435\u043D\u0442",
    personIcon: "\u0417\u043D\u0430\u0447\u043E\u043A",
    personIconLetter: "\u0411\u0443\u043A\u0432\u0430",
    personShuffle: "\u041F\u0435\u0440\u0435\u043C\u0435\u0448\u0430\u0442\u044C",
    personMe: "\u0412\u044B \u2014 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430",
    personMeKept: "\xAB\u042F\xBB \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F: \u043D\u043E\u0432\u044B\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438 \u0442\u043E, \u0447\u0442\u043E \u0432\u044B \u0434\u0435\u043B\u0430\u0435\u0442\u0435 \u0441\u0430\u043C\u0438, \u2014 \u0432\u0430\u0448\u0438.",
    personTaken: "\xAB{name}\xBB \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \u0432 \u0441\u043F\u0438\u0441\u043A\u0435",
    add: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C",
    typePeople: "\u041B\u044E\u0434\u0438",
    typeMark: "\u041E\u0442\u043C\u0435\u0442\u043A\u0430",
    findOrAddPerson: "\u041D\u0430\u0439\u0434\u0438\u0442\u0435 \u0438\u043B\u0438 \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044F",
    choosePeople: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u0435\u0439",
    choosePerson: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044F",
    vaultPeople: "\u0418\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u0438 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430",
    peopleOptionOrder: "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u0438\u043C\u0451\u043D",
    savePerson: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",
    tplFiles: "\u0424\u0430\u0439\u043B\u044B",
    addFileCamera: "\u0421\u043D\u044F\u0442\u044C \u0444\u043E\u0442\u043E",
    addFilePhotos: "\u0424\u043E\u0442\u043E \u0438 \u0432\u0438\u0434\u0435\u043E",
    addFileAny: "\u0424\u0430\u0439\u043B",
    relatedHere: "\u0421\u0432\u044F\u0437\u0430\u043D\u043E \u0441 \u044D\u0442\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435\u0439",
    relatedHereHint: "\u0421\u0442\u0440\u043E\u043A\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441\u0441\u044B\u043B\u0430\u044E\u0442\u0441\u044F \u043D\u0430 \u0437\u0430\u043C\u0435\u0442\u043A\u0443, \u043A\u0443\u0434\u0430 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0430 \u0431\u0430\u0437\u0430. \u0412\u0441\u0442\u0430\u0432\u043A\u0430 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u0441\u0432\u043E\u0439 \u0432\u0438\u0434: \u0431\u0430\u0437\u0430, \u043E\u0442\u043A\u0440\u044B\u0442\u0430\u044F \u0441\u0430\u043C\u0430 \u043F\u043E \u0441\u0435\u0431\u0435, \u0438 \u0434\u0440\u0443\u0433\u0438\u0435 \u0435\u0451 \u0432\u0441\u0442\u0430\u0432\u043A\u0438 \u043D\u0435 \u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F.",
    relatedHereAny: "\u041B\u044E\u0431\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u044D\u0442\u0443 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    relatedHereVia: "\u0427\u0435\u0440\u0435\u0437 \xAB{name}\xBB",
    relatedHereNoEmbed: "\u0420\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0443 \u0431\u0430\u0437\u044B, \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043D\u043E\u0439 \u0432 \u0437\u0430\u043C\u0435\u0442\u043A\u0443, \u0430 \u043D\u0435 \u0443 \u0431\u043B\u043E\u043A\u0430 \u0431\u0430\u0437\u044B, \u043D\u0430\u043F\u0438\u0441\u0430\u043D\u043D\u043E\u0433\u043E \u0432 \u0437\u0430\u043C\u0435\u0442\u043A\u0435.",
    cmdNewTask: "\u0411\u0430\u0437\u044B \u2014 \u043D\u043E\u0432\u0430\u044F \u0437\u0430\u0434\u0430\u0447\u0430",
    cmdNewRow: "\u0411\u0430\u0437\u044B \u2014 \u043D\u043E\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u0432 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439 \u0431\u0430\u0437\u0435",
    cmdOpenTasks: "\u0411\u0430\u0437\u044B \u2014 \u043E\u0442\u043A\u0440\u044B\u0442\u044C \xAB\u0417\u0430\u0434\u0430\u0447\u0438\xBB",
    cmdMarkDone: "\u0411\u0430\u0437\u044B \u2014 \u043E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443 \u043F\u043E\u0434 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0435\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u0443\u044E \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u043E\u0439 \u0438\u043B\u0438 \u043D\u0435\u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u043E\u0439",
    cmdSetStatus: "\u0411\u0430\u0437\u044B \u2014 \u0441\u043C\u0435\u043D\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0434 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0435\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439",
    cmdSetPriority: "\u0411\u0430\u0437\u044B \u2014 \u0441\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0434 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0435\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439",
    cmdSetAssignee: "\u0411\u0430\u0437\u044B \u2014 \u0441\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044F \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0434 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0435\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439",
    cmdSetDue: "\u0411\u0430\u0437\u044B \u2014 \u0441\u043C\u0435\u043D\u0438\u0442\u044C \u0441\u0440\u043E\u043A \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0434 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0435\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439",
    cmdUndo: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0432 \u0431\u0430\u0437\u0435",
    cmdRedo: "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0432 \u0431\u0430\u0437\u0435",
    redoAction: "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C",
    cmdNoRow: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043D\u0430\u0432\u0435\u0434\u0438\u0442\u0435 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u044C \u043D\u0430 \u0441\u0442\u0440\u043E\u043A\u0443 \u0431\u0430\u0437\u044B \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0435\u0451 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443.",
    cmdNoBase: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0431\u0430\u0437\u0443.",
    cmdNoField: "\u0412 \xAB{base}\xBB \u043D\u0435\u0442 \u043F\u043E\u043B\u044F \u0434\u043B\u044F \u044D\u0442\u043E\u0433\u043E.",
    statusGroup: "\u0413\u0440\u0443\u043F\u043F\u0430",
    statusBacklog: "\u0411\u044D\u043A\u043B\u043E\u0433",
    statusCancelled: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E",
    rollupOriginal: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043A\u0430\u043A \u0435\u0441\u0442\u044C",
    rollupUnique: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0440\u0430\u0437\u043D\u044B\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    rollupComputedHint: "\u0424\u043E\u0440\u043C\u0443\u043B\u0443 \u0434\u0440\u0443\u0433\u043E\u0439 \u0431\u0430\u0437\u044B \u0441\u0447\u0438\u0442\u0430\u044E\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0435\u0451 \u0432\u0438\u0434\u044B: \u0441\u0432\u043E\u0434\u043A\u0430 \u043C\u043E\u0436\u0435\u0442 \u043F\u043E\u0441\u0447\u0438\u0442\u0430\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438, \u043D\u043E \u043D\u0435 \u0441\u043B\u043E\u0436\u0438\u0442\u044C \u0435\u0451 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F.",
    rollupCount: "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0441\u0442\u0440\u043E\u043A",
    rollupCountValues: "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439",
    rollupCountUnique: "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0440\u0430\u0437\u043D\u044B\u0445 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439",
    rollupPercentChecked: "\u041F\u0440\u043E\u0446\u0435\u043D\u0442 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043D\u044B\u0445",
    rollupPercentGroup: "\u041F\u0440\u043E\u0446\u0435\u043D\u0442 \u0432 \u0433\u0440\u0443\u043F\u043F\u0435",
    rollupEarliest: "\u0421\u0430\u043C\u0430\u044F \u0440\u0430\u043D\u043D\u044F\u044F \u0434\u0430\u0442\u0430",
    rollupLatest: "\u0421\u0430\u043C\u0430\u044F \u043F\u043E\u0437\u0434\u043D\u044F\u044F \u0434\u0430\u0442\u0430",
    rollupNeedsRelation: "\u0421\u0432\u043E\u0434\u043A\u0430 \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u043F\u043E \u0441\u0432\u044F\u0437\u0438: \u0441\u043D\u0430\u0447\u0430\u043B\u0430 \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E-\u0441\u0432\u044F\u0437\u044C.",
    rollupRelation: "\u0421\u0432\u044F\u0437\u044C",
    rollupProperty: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    rollupCalculate: "\u0420\u0430\u0441\u0447\u0451\u0442",
    rollupGroup: "\u0413\u0440\u0443\u043F\u043F\u0430",
    rollupHint: "\u0421\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u043F\u043E \u0441\u0432\u044F\u0437\u0430\u043D\u043D\u044B\u043C \u0441\u0442\u0440\u043E\u043A\u0430\u043C \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435; \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u0438 \u0444\u0438\u043B\u044C\u0442\u0440 Obsidian \u0435\u0451 \u043D\u0435 \u0432\u0438\u0434\u044F\u0442: \u0441\u043E\u0440\u0442\u0438\u0440\u0443\u0439\u0442\u0435 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u0432\u0438\u0434\u0430, \u043E\u0442\u0431\u0438\u0440\u0430\u0439\u0442\u0435 \u0432 \xAB\u0414\u043E\u043F. \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445\xBB.",
    relatedFrom: "\u0421\u0441\u044B\u043B\u0430\u044E\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \xAB{name}\xBB",
    ownFilter: "\u0414\u043E\u043F. \u0443\u0441\u043B\u043E\u0432\u0438\u044F",
    ownFilterHint: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0434\u043E\u043B\u0436\u043D\u044B \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442\u044C \u043F\u043E\u0434 \u0432\u0441\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F, \u0432\u0434\u043E\u0431\u0430\u0432\u043E\u043A \u043A \u0444\u0438\u043B\u044C\u0442\u0440\u0443. \u0417\u0434\u0435\u0441\u044C \u0435\u0441\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0438, \u043E\u0431\u0440\u0430\u0442\u043D\u044B\u0435 \u0441\u0432\u044F\u0437\u0438, \u0433\u0440\u0443\u043F\u043F\u044B \u0441\u0442\u0430\u0442\u0443\u0441\u043E\u0432, \xAB\u043F\u0440\u043E\u0441\u0440\u043E\u0447\u0435\u043D\u043E\xBB \u0438 \xAB\u043D\u0430 \u044D\u0442\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435\xBB \u2014 \u0438\u0445 \u0444\u0438\u043B\u044C\u0442\u0440 Obsidian \u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442.",
    ownFilterAny: "\u0425\u0432\u0430\u0442\u0438\u0442 \u043E\u0434\u043D\u043E\u0433\u043E \u0438\u0437 \u0443\u0441\u043B\u043E\u0432\u0438\u0439",
    ownFilterHintAny: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0434\u043E\u043B\u0436\u043D\u044B \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442\u044C \u0445\u043E\u0442\u044F \u0431\u044B \u043F\u043E\u0434 \u043E\u0434\u043D\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u0435, \u0432\u0434\u043E\u0431\u0430\u0432\u043E\u043A \u043A \u0444\u0438\u043B\u044C\u0442\u0440\u0443. \u0417\u0434\u0435\u0441\u044C \u0435\u0441\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0438, \u043E\u0431\u0440\u0430\u0442\u043D\u044B\u0435 \u0441\u0432\u044F\u0437\u0438, \u0433\u0440\u0443\u043F\u043F\u044B \u0441\u0442\u0430\u0442\u0443\u0441\u043E\u0432, \xAB\u043F\u0440\u043E\u0441\u0440\u043E\u0447\u0435\u043D\u043E\xBB \u0438 \xAB\u043D\u0430 \u044D\u0442\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435\xBB \u2014 \u0438\u0445 \u0444\u0438\u043B\u044C\u0442\u0440 Obsidian \u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442.",
    pageTextNotSaved: "\u0422\u0435\u043A\u0441\u0442 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D: {error}",
    otherVersion: "\u0414\u0440\u0443\u0433\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F \u2014 {when}",
    bothVersionsKept: "\u042D\u0442\u0438 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u044B \u0438 \u0437\u0434\u0435\u0441\u044C, \u0438 \u0432 \u0434\u0440\u0443\u0433\u043E\u043C \u043C\u0435\u0441\u0442\u0435. \u041E\u0431\u0430 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u0430 \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u0432 \u0442\u0435\u043A\u0441\u0442\u0435: \u0434\u0440\u0443\u0433\u043E\u0439 \u2014 \u0431\u043B\u043E\u043A\u043E\u043C \u043D\u0438\u0436\u0435.",
    typeTags: "\u041C\u0435\u0442\u043A\u0438 Obsidian",
    tplLabels: "\u041C\u0435\u0442\u043A\u0438",
    sectionTitle: "\u0411\u0430\u0437\u044B \u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B",
    newPage: "\u041D\u043E\u0432\u0430\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430",
    newBase: "\u041D\u043E\u0432\u0430\u044F \u0431\u0430\u0437\u0430",
    addInside: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u0432\u043D\u0443\u0442\u0440\u044C",
    itemOpen: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C",
    itemOpenNewTab: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0432 \u043D\u043E\u0432\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435",
    itemRename: "\u041F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u0442\u044C",
    itemDuplicate: "\u0414\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    itemMoveTo: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u2026",
    bulkPickerPartial: "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0434\u043B\u044F {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A. \u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043C\u043E\u0436\u043D\u043E \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043E\u0434\u043D\u0438\u043C \u0448\u0430\u0433\u043E\u043C.",
    bulkPickerNotSaved: "\u0412\u044B\u0431\u043E\u0440 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043D\u0438 \u0432 \u043E\u0434\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0435.",
    rowDeleteExternalLink: "\u041D\u0430 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u0441\u0441\u044B\u043B\u0430\u0435\u0442\u0441\u044F \xAB{source}\xBB. \u041F\u0435\u0440\u0435\u0434 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u0435\u043C \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u0435 \u044D\u0442\u0443 \u0441\u0441\u044B\u043B\u043A\u0443.",
    rowFileLinksIndexing: "\u0414\u043E\u0436\u0434\u0438\u0442\u0435\u0441\u044C \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F \u0438\u043D\u0434\u0435\u043A\u0441\u0430\u0446\u0438\u0438 \u0441\u0441\u044B\u043B\u043E\u043A \u0432 Obsidian \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u044E.",
    rowMoveSubitems: "\u0421\u0442\u0440\u043E\u043A\u0430 \xAB{name}\xBB \u0432\u0445\u043E\u0434\u0438\u0442 \u0432 \u0434\u0435\u0440\u0435\u0432\u043E \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447. \u041F\u0435\u0440\u0435\u0434 \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u043E\u043C \u0432 \u0434\u0440\u0443\u0433\u0443\u044E \u0431\u0430\u0437\u0443 \u0441\u043D\u0438\u043C\u0438\u0442\u0435 \u0441\u0432\u044F\u0437\u044C \u0441 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0435\u043C \u0438\u043B\u0438 \u043F\u043E\u0434\u0437\u0430\u0434\u0430\u0447\u0430\u043C\u0438.",
    rowMoveExternalLink: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441 \u0444\u0430\u0439\u043B\u043E\u0432 \u0440\u0430\u0437\u043E\u0440\u0432\u0451\u0442 \u0441\u0441\u044B\u043B\u043A\u0443 \u0438\u0437 \xAB{source}\xBB. \u0418\u0437\u043C\u0435\u043D\u0438\u0442\u0435 \u044D\u0442\u0443 \u0441\u0441\u044B\u043B\u043A\u0443 \u043F\u0435\u0440\u0435\u0434 \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u043E\u043C \u0441\u0442\u0440\u043E\u043A\u0438.",
    cardMoveTo: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u043D\u0430 \u0434\u043E\u0441\u043A\u0435\u2026",
    itemDelete: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    moveToTop: "\u0412\u0435\u0440\u0445\u043D\u0438\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0440\u0430\u0437\u0434\u0435\u043B\u0430",
    moveTitle: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \xAB{name}\xBB \u0432",
    cleanUp: "\u0423\u0431\u0440\u0430\u0442\u044C \u043B\u0438\u0448\u043D\u0438\u0435 \u0444\u0430\u0439\u043B\u044B\u2026",
    baseSizeLine: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0430 \xB7 {files} \xB7 {size}",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \xB7 {files} \xB7 {size}",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \xB7 {files} \xB7 {size}",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \xB7 {files} \xB7 {size}"
    },
    filesCount: { one: "{count} \u0444\u0430\u0439\u043B", few: "{count} \u0444\u0430\u0439\u043B\u0430", many: "{count} \u0444\u0430\u0439\u043B\u043E\u0432", other: "{count} \u0444\u0430\u0439\u043B\u0430" },
    deletePageTitle: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \xAB{name}\xBB?",
    deleteBaseTitle: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0431\u0430\u0437\u0443 \xAB{name}\xBB?",
    deleteBaseText: "\u0423\u0434\u0430\u043B\u044F\u0435\u0442\u0441\u044F \u0432\u0441\u044F \u043F\u0430\u043F\u043A\u0430 \u0431\u0430\u0437\u044B: {size}. \u041D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0445, \u0433\u0434\u0435 \u043E\u043D\u0430 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u0430, \u0431\u0443\u0434\u0435\u0442 \xAB\u0411\u0430\u0437\u0430 \u0443\u0434\u0430\u043B\u0435\u043D\u0430\xBB.",
    deleteInsideText: {
      one: "\u0412\u043C\u0435\u0441\u0442\u0435 \u0441 \u043D\u0435\u0439 \u2014 {count} \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0439 \u044D\u043B\u0435\u043C\u0435\u043D\u0442: {names}.",
      few: "\u0412\u043C\u0435\u0441\u0442\u0435 \u0441 \u043D\u0435\u0439 \u2014 {count} \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0445 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430: {names}.",
      many: "\u0412\u043C\u0435\u0441\u0442\u0435 \u0441 \u043D\u0435\u0439 \u2014 {count} \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0445 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432: {names}.",
      other: "\u0412\u043C\u0435\u0441\u0442\u0435 \u0441 \u043D\u0435\u0439 \u2014 {count} \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0433\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430: {names}."
    },
    deleteConfirm: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    cancel: "\u041E\u0442\u043C\u0435\u043D\u0430",
    itemDeleted: "\xAB{name}\xBB \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443",
    deleteFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u0435\u043D\u043E: {error}",
    deleteStaged: "\u041E\u0442 \u043F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0435\u0433\u043E \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u043F\u0430\u043F\u043A\u0430 {staging}. \u041F\u0435\u0440\u0435\u0434 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u0435\u043C \u0431\u0430\u0437\u044B \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0435\u0451 \u0438 \u043F\u0430\u043F\u043A\u0443 {path}.",
    createFailed: "\u041D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E: {error}",
    baseDeleted: "\u0411\u0430\u0437\u0430 \u0443\u0434\u0430\u043B\u0435\u043D\u0430",
    baseDeletedNamed: "\u0411\u0430\u0437\u0430 \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u0430",
    copyOf: "{name} (\u043A\u043E\u043F\u0438\u044F)",
    cleanTitle: "\u0423\u0431\u0440\u0430\u0442\u044C \u043B\u0438\u0448\u043D\u0438\u0435 \u0444\u0430\u0439\u043B\u044B \xAB{name}\xBB",
    cleanText: "\u042D\u0442\u0438 \u0444\u0430\u0439\u043B\u044B \u043D\u0438 \u043A \u0447\u0435\u043C\u0443 \u0432 \u0431\u0430\u0437\u0435 \u043D\u0435 \u043E\u0442\u043D\u043E\u0441\u044F\u0442\u0441\u044F. \u041E\u043D\u0438 \u0443\u0434\u0430\u043B\u044F\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F.",
    cleanNothing: "\u0412 \xAB{name}\xBB \u043D\u0435\u0447\u0435\u0433\u043E \u043E\u0447\u0438\u0449\u0430\u0442\u044C",
    cleanFilesRow: "\u0424\u0430\u0439\u043B\u044B \u0443\u0434\u0430\u043B\u0451\u043D\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438",
    cleanUnreadable: "\u041D\u0435\u0447\u0438\u0442\u0430\u0435\u043C\u043E\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043F\u043E\u043B\u044F",
    cleanDuplicate: "\u0412\u0442\u043E\u0440\u043E\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043F\u043E\u043B\u044F \xAB{prop}\xBB",
    cleanNoForward: "\u041E\u0431\u0440\u0430\u0442\u043D\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \u0443\u0434\u0430\u043B\u0451\u043D\u043D\u043E\u0439 \u0441\u0432\u044F\u0437\u0438 \xAB{prop}\xBB",
    cleanNoRelation: "\u0421\u0432\u043E\u0434\u043A\u0430 \xAB{prop}\xBB \u043F\u043E \u0443\u0434\u0430\u043B\u0451\u043D\u043D\u043E\u0439 \u0441\u0432\u044F\u0437\u0438",
    cleanTotal: "\u0412\u0441\u0435\u0433\u043E: {files} \xB7 {size}",
    cleanConfirm: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443",
    cleanDone: "\u041F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443: {files} \xB7 {size}",
    pageCrumb: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430",
    deletePage: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    pageDeleted: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \xAB{title}\xBB \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0430 \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443",
    tagsPick: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0438\u043B\u0438 \u0441\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043C\u0435\u0442\u043A\u0438",
    pinnedSummary: "{name}: {first} \u0438 \u0435\u0449\u0451 {count}",
    pinnedLabelCount: {
      one: "{count} \u043C\u0435\u0442\u043A\u0430",
      few: "{count} \u043C\u0435\u0442\u043A\u0438",
      many: "{count} \u043C\u0435\u0442\u043E\u043A",
      other: "{count} \u043C\u0435\u0442\u043A\u0438"
    },
    tagsFind: "\u041D\u0430\u0439\u0434\u0438\u0442\u0435 \u0438\u043B\u0438 \u0441\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043C\u0435\u0442\u043A\u0443",
    tagsCreate: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C",
    tagsNone: "\u0412 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043C\u0435\u0442\u043E\u043A",
    tagsTaken: "\u0412 \u0431\u0430\u0437\u0435 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xABtags\xBB: \u043F\u043E\u043B\u0435 \u043C\u0435\u0442\u043E\u043A \u2014 \u044D\u0442\u043E \u043E\u043D\u043E.",
    nameTitle: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435",
    deleteInsideBases: {
      one: "\u0411\u0430\u0437\u0430 \u0432\u043D\u0443\u0442\u0440\u0438 \u0443\u0439\u0434\u0451\u0442 \u0441\u043E \u0432\u0441\u0435\u043C\u0438 \u0441\u0442\u0440\u043E\u043A\u0430\u043C\u0438 \u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438: {size}.",
      few: "{count} \u0431\u0430\u0437\u044B \u0432\u043D\u0443\u0442\u0440\u0438 \u0443\u0439\u0434\u0443\u0442 \u0441\u043E \u0432\u0441\u0435\u043C\u0438 \u0441\u0442\u0440\u043E\u043A\u0430\u043C\u0438 \u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438: {size}.",
      many: "{count} \u0431\u0430\u0437 \u0432\u043D\u0443\u0442\u0440\u0438 \u0443\u0439\u0434\u0443\u0442 \u0441\u043E \u0432\u0441\u0435\u043C\u0438 \u0441\u0442\u0440\u043E\u043A\u0430\u043C\u0438 \u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438: {size}.",
      other: "{count} \u0431\u0430\u0437\u044B \u0432\u043D\u0443\u0442\u0440\u0438 \u0443\u0439\u0434\u0443\u0442 \u0441\u043E \u0432\u0441\u0435\u043C\u0438 \u0441\u0442\u0440\u043E\u043A\u0430\u043C\u0438 \u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438: {size}."
    },
    duplicateTitle: "\u0414\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C \xAB{name}\xBB",
    duplicateInsideText: {
      one: "\u0412\u043D\u0443\u0442\u0440\u0438: {names}. \u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u043E \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u043C\u0438?",
      few: "\u0412\u043D\u0443\u0442\u0440\u0438 {count} \u2014 {names}. \u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u043E \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u043C\u0438?",
      many: "\u0412\u043D\u0443\u0442\u0440\u0438 {count} \u2014 {names}. \u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u043E \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u043C\u0438?",
      other: "\u0412\u043D\u0443\u0442\u0440\u0438 {count} \u2014 {names}. \u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u043E \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u043C\u0438?"
    },
    duplicateOnlyPage: "\u0422\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443",
    duplicateWithInside: "\u0421\u043E \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u043C\u0438",
    copyProgress: "\u041A\u043E\u043F\u0438\u0440\u0443\u044E \xAB{name}\xBB: {done} \u0438\u0437 {total}",
    pagesInside: "\u0412\u043D\u0443\u0442\u0440\u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B",
    twoWayOffTitle: "\u041D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0441\u0432\u044F\u0437\u044C \u0432 \xAB{base}\xBB?",
    twoWayOffText: "\u041F\u043E\u043B\u0435 \xAB{field}\xBB \u0443\u0439\u0434\u0451\u0442 \u0438\u0437 \u0432\u0438\u0434\u043E\u0432 \xAB{base}\xBB. \u0421\u0441\u044B\u043B\u043A\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u0432 \xAB{links}\xBB \u2014 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0441\u043D\u043E\u0432\u0430, \u0438 \u0442\u043E \u0436\u0435 \u043F\u043E\u043B\u0435 \u0432\u0435\u0440\u043D\u0451\u0442\u0441\u044F \u043D\u0430 \u0441\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E.",
    twoWayOffRollups: {
      one: "\u0421\u0432\u0451\u0440\u0442\u043A\u0430 \u043F\u043E \u043D\u0435\u043C\u0443 \u0434\u043E \u0442\u0435\u0445 \u043F\u043E\u0440 \u0431\u0443\u0434\u0435\u0442 \u043F\u0443\u0441\u0442\u043E\u0439: {names}.",
      few: "{count} \u0441\u0432\u0451\u0440\u0442\u043A\u0438 \u043F\u043E \u043D\u0435\u043C\u0443 \u0434\u043E \u0442\u0435\u0445 \u043F\u043E\u0440 \u0431\u0443\u0434\u0443\u0442 \u043F\u0443\u0441\u0442\u044B\u043C\u0438: {names}.",
      many: "{count} \u0441\u0432\u0451\u0440\u0442\u043E\u043A \u043F\u043E \u043D\u0435\u043C\u0443 \u0434\u043E \u0442\u0435\u0445 \u043F\u043E\u0440 \u0431\u0443\u0434\u0443\u0442 \u043F\u0443\u0441\u0442\u044B\u043C\u0438: {names}.",
      other: "{count} \u0441\u0432\u0451\u0440\u0442\u043A\u0438 \u043F\u043E \u043D\u0435\u043C\u0443 \u0434\u043E \u0442\u0435\u0445 \u043F\u043E\u0440 \u0431\u0443\u0434\u0443\u0442 \u043F\u0443\u0441\u0442\u044B\u043C\u0438: {names}."
    },
    twoWayOffButton: "\u041D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C",
    ownHidden: {
      one: "\u0421\u043A\u0440\u044B\u0442\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u043C\u0438 \u0411\u0443\u0431\u044B: {count}",
      few: "\u0421\u043A\u0440\u044B\u0442\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u043C\u0438 \u0411\u0443\u0431\u044B: {count}",
      many: "\u0421\u043A\u0440\u044B\u0442\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u043C\u0438 \u0411\u0443\u0431\u044B: {count}",
      other: "\u0421\u043A\u0440\u044B\u0442\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u043C\u0438 \u0411\u0443\u0431\u044B: {count}"
    },
    ownEdit: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0443\u0441\u043B\u043E\u0432\u0438\u044F",
    ownBadge: {
      one: "+{count} \u0443\u0441\u043B\u043E\u0432\u0438\u0435 \u0411\u0443\u0431\u044B",
      few: "+{count} \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u0411\u0443\u0431\u044B",
      many: "+{count} \u0443\u0441\u043B\u043E\u0432\u0438\u0439 \u0411\u0443\u0431\u044B",
      other: "+{count} \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u0411\u0443\u0431\u044B"
    },
    blindFilter: "\u0424\u0438\u043B\u044C\u0442\u0440 Obsidian \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 {names}: \u044D\u0442\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u0411\u0443\u0431\u0430, Obsidian \u0435\u0433\u043E \u043D\u0435 \u0432\u0438\u0434\u0438\u0442. \u0424\u0438\u043B\u044C\u0442\u0440\u0443\u0439\u0442\u0435 \u043F\u043E \u043D\u0435\u043C\u0443 \u0432",
    blindFilterNotice: "\u0424\u0438\u043B\u044C\u0442\u0440 Obsidian \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 {names} \u2014 \u044D\u0442\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u0411\u0443\u0431\u0430, Obsidian \u0435\u0433\u043E \u043D\u0435 \u0432\u0438\u0434\u0438\u0442, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0442\u0430\u0431\u043B\u0438\u0446\u0430 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043F\u0443\u0441\u0442\u043E\u0439. \u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u0435 \u0432 \xAB\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0432\u0438\u0434\u0430\xBB \u2192 \xAB\u0414\u043E\u043F. \u0443\u0441\u043B\u043E\u0432\u0438\u044F\xBB.",
    relNowIn: "\u0441\u0435\u0439\u0447\u0430\u0441: {title}",
    relMoveDetails: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441 \u0441\u0432\u044F\u0437\u0438",
    relMoveText: "\u0421\u0435\u0439\u0447\u0430\u0441 \u044D\u0442\u0430 \u0441\u0442\u0440\u043E\u043A\u0430 \u0441\u0432\u044F\u0437\u0430\u043D\u0430 \u0441 \xAB{from}\xBB. \u041F\u0440\u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u0438 \u0441\u0432\u044F\u0437\u044C \u043F\u0435\u0440\u0435\u0439\u0434\u0451\u0442 \u043A \xAB{to}\xBB.",
    moveRowsTitle: {
      one: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 {count} \u0441\u0442\u0440\u043E\u043A\u0443 \xAB{base}\xBB?",
      few: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 {count} \u0441\u0442\u0440\u043E\u043A\u0438 \xAB{base}\xBB?",
      many: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 {count} \u0441\u0442\u0440\u043E\u043A \xAB{base}\xBB?",
      other: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 {count} \u0441\u0442\u0440\u043E\u043A\u0438 \xAB{base}\xBB?"
    },
    moveRowsText: {
      one: "\u0412 \xAB{field}\xBB \u043E\u0434\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430: {count} \u0441\u0442\u0440\u043E\u043A\u0430 \u0431\u0443\u0434\u0435\u0442 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u0430 \u0432 \xAB{title}\xBB \u0438\u0437 \u0434\u0440\u0443\u0433\u043E\u0439.",
      few: "\u0412 \xAB{field}\xBB \u043E\u0434\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430: {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0431\u0443\u0434\u0443\u0442 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \xAB{title}\xBB \u0438\u0437 \u0434\u0440\u0443\u0433\u0438\u0445.",
      many: "\u0412 \xAB{field}\xBB \u043E\u0434\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430: {count} \u0441\u0442\u0440\u043E\u043A \u0431\u0443\u0434\u0443\u0442 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \xAB{title}\xBB \u0438\u0437 \u0434\u0440\u0443\u0433\u0438\u0445.",
      other: "\u0412 \xAB{field}\xBB \u043E\u0434\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430: {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0431\u0443\u0434\u0443\u0442 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \xAB{title}\xBB \u0438\u0437 \u0434\u0440\u0443\u0433\u0438\u0445."
    },
    moveRowsButton: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438",
    copiedBasesRepaired: {
      one: "\u041F\u0430\u043F\u043A\u0443 \u0431\u0430\u0437\u044B \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043B\u0438 \u0432\u0440\u0443\u0447\u043D\u0443\u044E: \xAB{names}\xBB \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u0430 \u0441\u0432\u043E\u0439 \u043D\u043E\u043C\u0435\u0440 \u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0431\u0430\u0437\u044B.",
      few: "{count} \u043F\u0430\u043F\u043A\u0438 \u0431\u0430\u0437 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043B\u0438 \u0432\u0440\u0443\u0447\u043D\u0443\u044E: {names} \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u0438 \u0441\u0432\u043E\u0438 \u043D\u043E\u043C\u0435\u0440\u0430 \u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0445 \u0431\u0430\u0437.",
      many: "{count} \u043F\u0430\u043F\u043E\u043A \u0431\u0430\u0437 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043B\u0438 \u0432\u0440\u0443\u0447\u043D\u0443\u044E: {names} \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u0438 \u0441\u0432\u043E\u0438 \u043D\u043E\u043C\u0435\u0440\u0430 \u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0445 \u0431\u0430\u0437.",
      other: "{count} \u043F\u0430\u043F\u043A\u0438 \u0431\u0430\u0437 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043B\u0438 \u0432\u0440\u0443\u0447\u043D\u0443\u044E: {names} \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u0438 \u0441\u0432\u043E\u0438 \u043D\u043E\u043C\u0435\u0440\u0430 \u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0445 \u0431\u0430\u0437."
    },
    limitHintReverse: "\u042D\u0442\u043E \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0435 \u043F\u043E\u043B\u044F \xAB{field}\xBB \u0432 \u0431\u0430\u0437\u0435 \xAB{base}\xBB, \u0434\u0440\u0443\u0433\u043E\u0439 \u0441\u0442\u043E\u0440\u043E\u043D\u044B \u044D\u0442\u043E\u0439 \u0441\u0432\u044F\u0437\u0438: \u0441 \u043E\u0434\u043D\u043E\u0439 \u0441\u0432\u044F\u0437\u044C\u044E \u0441\u0442\u0440\u043E\u043A\u0430 \u0442\u0430\u043C \u0441\u0441\u044B\u043B\u0430\u0435\u0442\u0441\u044F \u043D\u0430 \u043E\u0434\u043D\u0443 \u0441\u0442\u0440\u043E\u043A\u0443 \u0437\u0434\u0435\u0441\u044C, \u0438 \u043D\u043E\u0432\u044B\u0439 \u0432\u044B\u0431\u043E\u0440 \u0437\u0430\u043C\u0435\u043D\u044F\u0435\u0442 \u043F\u0440\u0435\u0436\u043D\u0438\u0439.",
    indexingNote: "Obsidian \u0438\u043D\u0434\u0435\u043A\u0441\u0438\u0440\u0443\u0435\u0442 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u2014 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438 \u0438\u0442\u043E\u0433\u0438 \u0431\u0430\u0437\u044B \u043E\u0431\u043D\u043E\u0432\u044F\u0442\u0441\u044F, \u043A\u043E\u0433\u0434\u0430 \u043E\u043D \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u0442.",
    repeatAfter: {
      one: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u0435\u043D\u044C \u043F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F",
      few: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u043D\u044F \u043F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F",
      many: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u043D\u0435\u0439 \u043F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F",
      other: "\u0427\u0435\u0440\u0435\u0437 {count} \u0434\u043D\u044F \u043F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F"
    },
    repeatEveryDay: {
      one: "\u041A\u0430\u0436\u0434\u044B\u0439 \u0434\u0435\u043D\u044C",
      few: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u0434\u043D\u044F",
      many: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u0434\u043D\u0435\u0439",
      other: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u0434\u043D\u044F"
    },
    repeatEveryWeek: {
      one: "\u041A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E",
      few: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043D\u0435\u0434\u0435\u043B\u0438",
      many: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043D\u0435\u0434\u0435\u043B\u044C",
      other: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043D\u0435\u0434\u0435\u043B\u0438"
    },
    repeatEveryMonth: {
      one: "\u041A\u0430\u0436\u0434\u044B\u0439 \u043C\u0435\u0441\u044F\u0446",
      few: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043C\u0435\u0441\u044F\u0446\u0430",
      many: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043C\u0435\u0441\u044F\u0446\u0435\u0432",
      other: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043C\u0435\u0441\u044F\u0446\u0430"
    },
    repeatEveryYear: {
      one: "\u041A\u0430\u0436\u0434\u044B\u0439 \u0433\u043E\u0434",
      few: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u0433\u043E\u0434\u0430",
      many: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u043B\u0435\u0442",
      other: "\u041A\u0430\u0436\u0434\u044B\u0435 {count} \u0433\u043E\u0434\u0430"
    },
    repeatLastDay: "\u0432 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u0434\u0435\u043D\u044C",
    repeatMonthDay: "{day}-\u0433\u043E \u0447\u0438\u0441\u043B\u0430",
    qaToday: "\u0441\u0435\u0433\u043E\u0434\u043D\u044F",
    qaTomorrow: "\u0437\u0430\u0432\u0442\u0440\u0430",
    qaAfterTomorrow: "\u043F\u043E\u0441\u043B\u0435\u0437\u0430\u0432\u0442\u0440\u0430",
    qaSunday: "\u0432\u0441|\u0432\u043E\u0441\u043A\u0440\u0435\u0441\u0435\u043D\u044C\u0435",
    qaMonday: "\u043F\u043D|\u043F\u043E\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u0438\u043A",
    qaTuesday: "\u0432\u0442|\u0432\u0442\u043E\u0440\u043D\u0438\u043A",
    qaWednesday: "\u0441\u0440|\u0441\u0440\u0435\u0434\u0430|\u0441\u0440\u0435\u0434\u0443",
    qaThursday: "\u0447\u0442|\u0447\u0435\u0442\u0432\u0435\u0440\u0433",
    qaFriday: "\u043F\u0442|\u043F\u044F\u0442\u043D\u0438\u0446\u0430|\u043F\u044F\u0442\u043D\u0438\u0446\u0443",
    qaSaturday: "\u0441\u0431|\u0441\u0443\u0431\u0431\u043E\u0442\u0430|\u0441\u0443\u0431\u0431\u043E\u0442\u0443",
    qaOn: "\u0432|\u0432\u043E|\u043D\u0430|\u043A",
    qaAtTime: "\u0432",
    pageFilesUnverified: "\u0418\u0441\u0445\u043E\u0434\u043D\u0430\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430.",
    pageFilesKept: "\u0414\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446: {paths}",
    qaVersion: "\u0432\u0435\u0440\u0441\u0438\u044F|\u0440\u0435\u043B\u0438\u0437",
    qaKeepDate: "\u041E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \xAB{text}\xBB \u0432 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0438",
    qaIn: "\u0447\u0435\u0440\u0435\u0437",
    qaOne: "\u043E\u0434\u0438\u043D|\u043E\u0434\u043D\u0443|\u043E\u0434\u043D\u0430",
    qaDays: "\u0434\u0435\u043D\u044C|\u0434\u043D\u044F|\u0434\u043D\u0435\u0439|\u0434\u043D",
    qaWeeks: "\u043D\u0435\u0434\u0435\u043B\u044E|\u043D\u0435\u0434\u0435\u043B\u0438|\u043D\u0435\u0434\u0435\u043B\u044C|\u043D\u0435\u0434",
    qaMonths: "\u043C\u0435\u0441\u044F\u0446|\u043C\u0435\u0441\u044F\u0446\u0430|\u043C\u0435\u0441\u044F\u0446\u0435\u0432|\u043C\u0435\u0441",
    qaYears: "\u0433\u043E\u0434|\u0433\u043E\u0434\u0430|\u043B\u0435\u0442",
    qaUrgent: "\u0441\u0440\u043E\u0447\u043D\u044B\u0439|\u0441\u0440\u043E\u0447\u043D\u043E|\u0441\u0440\u043E\u0447\u043D\u0430\u044F",
    qaHigh: "\u0432\u044B\u0441\u043E\u043A\u0438\u0439|\u0432\u044B\u0441\u043E\u043A\u0430\u044F",
    qaMedium: "\u0441\u0440\u0435\u0434\u043D\u0438\u0439|\u0441\u0440\u0435\u0434\u043D\u044F\u044F",
    qaLow: "\u043D\u0438\u0437\u043A\u0438\u0439|\u043D\u0438\u0437\u043A\u0430\u044F",
    repeatWordEvery: "\u043A\u0430\u0436\u0434\u044B\u0439|\u043A\u0430\u0436\u0434\u0443\u044E|\u043A\u0430\u0436\u0434\u043E\u0435|\u043A\u0430\u0436\u0434\u044B\u0435|\u043A\u0430\u0436\u0434\u043E\u0439",
    repeatWordAfterDone: "\u043F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F",
    repeatWordLast: "\u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439|\u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0435|\u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0433\u043E",
    repeatWordDaily: "\u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u043E|\u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u044B\u0439|\u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u0430\u044F|\u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u043E\u0435|\u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u044B\u0435",
    repeatWordWeekly: "\u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u043E|\u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u044B\u0439|\u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u0430\u044F|\u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u043E\u0435|\u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u044B\u0435",
    repeatWordMonthly: "\u0435\u0436\u0435\u043C\u0435\u0441\u044F\u0447\u043D\u043E|\u0435\u0436\u0435\u043C\u0435\u0441\u044F\u0447\u043D\u044B\u0439|\u0435\u0436\u0435\u043C\u0435\u0441\u044F\u0447\u043D\u0430\u044F|\u0435\u0436\u0435\u043C\u0435\u0441\u044F\u0447\u043D\u043E\u0435|\u0435\u0436\u0435\u043C\u0435\u0441\u044F\u0447\u043D\u044B\u0435",
    repeatWordYearly: "\u0435\u0436\u0435\u0433\u043E\u0434\u043D\u043E|\u0435\u0436\u0435\u0433\u043E\u0434\u043D\u044B\u0439|\u0435\u0436\u0435\u0433\u043E\u0434\u043D\u0430\u044F|\u0435\u0436\u0435\u0433\u043E\u0434\u043D\u043E\u0435|\u0435\u0436\u0435\u0433\u043E\u0434\u043D\u044B\u0435",
    repeatWordOnce: "\u0440\u0430\u0437",
    repeatWordPer: "\u0432",
    repeatWordBy: "\u043F\u043E",
    repeatWordAnd: "\u0438",
    repeatWordTwo: "\u0434\u0432\u0430|\u0434\u0432\u0435|\u0432\u0442\u043E\u0440\u0443\u044E|\u0432\u0442\u043E\u0440\u043E\u0439|\u0432\u0442\u043E\u0440\u043E\u0435",
    repeatWordThree: "\u0442\u0440\u0438|\u0442\u0440\u0435\u0442\u044C\u044E|\u0442\u0440\u0435\u0442\u0438\u0439|\u0442\u0440\u0435\u0442\u044C\u0435",
    repeatWordMonthDay: "\u0447\u0438\u0441\u043B\u043E|\u0447\u0438\u0441\u043B\u0430|\u043A\u0430\u0436\u0434\u043E\u0433\u043E|\u043C\u0435\u0441\u044F\u0446\u0430",
    repeatOrdinalEnd: "\u0435|\u0433\u043E|\u043E\u0435|\u043E\u0433\u043E",
    repeatPhraseWeekdays: "\u043F\u043E \u0431\u0443\u0434\u043D\u044F\u043C|\u0431\u0443\u0434\u043D\u0438|\u0432 \u0431\u0443\u0434\u043D\u0438|\u043A\u0430\u0436\u0434\u044B\u0439 \u0431\u0443\u0434\u043D\u0438\u0439 \u0434\u0435\u043D\u044C|\u043F\u043E \u0431\u0443\u0434\u043D\u0438\u043C \u0434\u043D\u044F\u043C|\u043F\u043E \u0440\u0430\u0431\u043E\u0447\u0438\u043C \u0434\u043D\u044F\u043C|\u0440\u0430\u0431\u043E\u0447\u0438\u0435 \u0434\u043D\u0438|\u0432 \u0440\u0430\u0431\u043E\u0447\u0438\u0435 \u0434\u043D\u0438|\u043A\u0430\u0436\u0434\u044B\u0439 \u0440\u0430\u0431\u043E\u0447\u0438\u0439 \u0434\u0435\u043D\u044C",
    repeatPhraseWeekends: "\u043F\u043E \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u043C|\u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0435|\u0432 \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0435|\u043A\u0430\u0436\u0434\u044B\u0435 \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0435|\u043F\u043E \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u043C \u0434\u043D\u044F\u043C",
    repeatSundays: "\u0432\u043E\u0441\u043A\u0440\u0435\u0441\u0435\u043D\u044C\u044F\u043C|\u0432\u043E\u0441\u043A\u0440\u0435\u0441\u0435\u043D\u044C\u044F",
    repeatMondays: "\u043F\u043E\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u0438\u043A\u0430\u043C|\u043F\u043E\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u0438\u043A\u0438",
    repeatTuesdays: "\u0432\u0442\u043E\u0440\u043D\u0438\u043A\u0430\u043C|\u0432\u0442\u043E\u0440\u043D\u0438\u043A\u0438",
    repeatWednesdays: "\u0441\u0440\u0435\u0434\u0430\u043C|\u0441\u0440\u0435\u0434\u044B",
    repeatThursdays: "\u0447\u0435\u0442\u0432\u0435\u0440\u0433\u0430\u043C|\u0447\u0435\u0442\u0432\u0435\u0440\u0433\u0438",
    repeatFridays: "\u043F\u044F\u0442\u043D\u0438\u0446\u0430\u043C|\u043F\u044F\u0442\u043D\u0438\u0446\u044B",
    repeatSaturdays: "\u0441\u0443\u0431\u0431\u043E\u0442\u0430\u043C|\u0441\u0443\u0431\u0431\u043E\u0442\u044B",
    typeRepeat: "\u041F\u043E\u0432\u0442\u043E\u0440",
    typesBasic: "\u041E\u0441\u043D\u043E\u0432\u043D\u044B\u0435",
    viewSectionShow: "\u0427\u0442\u043E \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442",
    viewSectionLook: "\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435",
    viewSectionBase: "\u0411\u0430\u0437\u0430",
    typesAdvanced: "\u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u043D\u044B\u0435",
    tplTasks: "\u0417\u0430\u0434\u0430\u0447\u0438",
    tplProjects: "\u041F\u0440\u043E\u0435\u043A\u0442\u044B",
    tplAreas: "\u041E\u0431\u043B\u0430\u0441\u0442\u0438",
    tplDue: "\u0421\u0440\u043E\u043A",
    tplProject: "\u041F\u0440\u043E\u0435\u043A\u0442",
    tplAssignee: "\u0418\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C",
    tplAttention: "\u0412\u043D\u0438\u043C\u0430\u043D\u0438\u0435 \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430",
    tplArea: "\u041E\u0431\u043B\u0430\u0441\u0442\u044C",
    tplProgress: "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441",
    tplMe: "\u042F",
    tplAgent: "\u0410\u0433\u0435\u043D\u0442",
    tplNeeded: "\u041D\u0443\u0436\u043D\u043E",
    tplAnswered: "\u041E\u0442\u0432\u0435\u0447\u0435\u043D\u043E",
    tplBacklog: "\u0411\u044D\u043A\u043B\u043E\u0433",
    tplToDo: "\u041A \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044E",
    tplInProgress: "\u0412 \u0440\u0430\u0431\u043E\u0442\u0435",
    tplDone: "\u0413\u043E\u0442\u043E\u0432\u043E",
    tplCanceled: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E",
    tplPaused: "\u041D\u0430 \u043F\u0430\u0443\u0437\u0435",
    tplActive: "\u0410\u043A\u0442\u0438\u0432\u043D\u0430",
    tplArchived: "\u0412 \u0430\u0440\u0445\u0438\u0432\u0435",
    tplViewArchive: "\u0410\u0440\u0445\u0438\u0432",
    tplViewActive: "\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435",
    tplViewDone: "\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u044B\u0435",
    tplViewProjects: "\u041F\u0440\u043E\u0435\u043A\u0442\u044B",
    tplViewFinished: "\u0417\u0430\u0432\u0435\u0440\u0448\u0451\u043D\u043D\u044B\u0435",
    tplViewAttention: "\u0412\u043D\u0438\u043C\u0430\u043D\u0438\u0435",
    tplViewResources: "\u0420\u0435\u0441\u0443\u0440\u0441\u044B",
    tplViewAreasActive: "\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435",
    tplTabMine: "\u041C\u043E\u0438",
    tplTabAgents: "\u0410\u0433\u0435\u043D\u0442\u0441\u043A\u0438\u0435",
    tplTabAttention: "\u0422\u0440\u0435\u0431\u0443\u044E\u0442 \u0432\u043D\u0438\u043C\u0430\u043D\u0438\u044F",
    dateOverdue: "\u041F\u0440\u043E\u0441\u0440\u043E\u0447\u0435\u043D\u043E",
    dateNext7: "7 \u0434\u043D\u0435\u0439",
    dateLater: "\u041F\u043E\u0437\u0436\u0435",
    dateNone: "\u0411\u0435\u0437 \u0441\u0440\u043E\u043A\u0430",
    templatePlaceholder: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0448\u0430\u0431\u043B\u043E\u043D \u043D\u043E\u0432\u043E\u0439 \u0431\u0430\u0437\u044B",
    templateEmpty: "\u041F\u0443\u0441\u0442\u0430\u044F",
    templateEmptyNote: "\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u0441 \u043E\u0434\u043D\u0438\u043C \u043F\u043E\u043B\u0435\u043C \xAB\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435\xBB",
    templateTasksNote: "\u0421\u043F\u0438\u0441\u043E\u043A \u0437\u0430\u0434\u0430\u0447 \u043F\u043E \u0441\u0440\u043E\u043A\u0430\u043C \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C \u0438 \u0431\u044B\u0441\u0442\u0440\u044B\u043C \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u0435\u043C",
    templateProjectsNote: "\u041F\u0440\u043E\u0435\u043A\u0442\u044B \u0441 \u0437\u0430\u0434\u0430\u0447\u0430\u043C\u0438 \u0438 \u043E\u0431\u043B\u0430\u0441\u0442\u044F\u043C\u0438: \u0434\u043E\u0441\u043A\u0430 \u043F\u043E \u0441\u0442\u0430\u0442\u0443\u0441\u0430\u043C, \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441, \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u0437\u0430\u0434\u0430\u0447",
    templateAreasNote: "\u041E\u0431\u043B\u0430\u0441\u0442\u0438 \u0436\u0438\u0437\u043D\u0438 \u0438 \u0440\u0430\u0431\u043E\u0442\u044B: \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0438 \u0432 \u0430\u0440\u0445\u0438\u0432\u0435",
    templateLinkTitle: "\u0421\u0432\u044F\u0437\u0430\u0442\u044C \xAB{name}\xBB \u0441 \u0442\u0440\u0435\u043A\u0435\u0440\u043E\u043C?",
    templateLinkText: "\u0412 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C {names}. \u0421\u0432\u044F\u0437\u0430\u043D\u043D\u0430\u044F \u2014 \u043D\u043E\u0432\u0430\u044F \u0431\u0430\u0437\u0430 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0441 \u043D\u0438\u043C\u0438; \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u0430\u044F \u2014 \u0431\u0435\u0437 \u0441\u0432\u044F\u0437\u0435\u0439.",
    templateLink: "\u0421\u0432\u044F\u0437\u0430\u0442\u044C",
    templateAlone: "\u041E\u0442\u0434\u0435\u043B\u044C\u043D\u043E",
    templateMade: "\u0421\u043E\u0437\u0434\u0430\u043D\u044B \u0438 \u0441\u0432\u044F\u0437\u0430\u043D\u044B: {names}",
    dateGrouping: "\u0414\u0430\u0442\u044B",
    dateGroupDay: "\u041F\u043E \u0434\u043D\u044F\u043C",
    dateGroupRelative: "\u041F\u043E \u0441\u0440\u043E\u043A\u0443",
    dateGroupWeek: "\u041F\u043E \u043D\u0435\u0434\u0435\u043B\u044F\u043C",
    dateGroupMonth: "\u041F\u043E \u043C\u0435\u0441\u044F\u0446\u0430\u043C",
    dateGroupYear: "\u041F\u043E \u0433\u043E\u0434\u0430\u043C",
    groupWeekOf: "\u041D\u0435\u0434\u0435\u043B\u044F \u0441 {date}",
    statusGrouping: "\u0421\u0442\u0430\u0442\u0443\u0441",
    statusGroupOption: "\u041F\u043E \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u0443",
    statusGroupGroup: "\u041F\u043E \u0433\u0440\u0443\u043F\u043F\u0435",
    textGrouping: "\u0422\u0435\u043A\u0441\u0442",
    textGroupExact: "\u0422\u043E\u0447\u043D\u043E",
    textGroupLetter: "\u041F\u043E \u043F\u0435\u0440\u0432\u043E\u0439 \u0431\u0443\u043A\u0432\u0435",
    groupSort: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430",
    groupSortManual: "\u0412\u0440\u0443\u0447\u043D\u0443\u044E",
    groupSortAsc: "\u041F\u043E \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u0430\u043D\u0438\u044E",
    groupSortDesc: "\u041F\u043E \u0443\u0431\u044B\u0432\u0430\u043D\u0438\u044E",
    groupsReset: "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C",
    groupsResetHint: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u043F\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F\u043C",
    hideAllGroups: "\u0421\u043A\u0440\u044B\u0442\u044C \u0432\u0441\u0435",
    showAllGroups: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0441\u0435",
    pinColumn: "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u043A\u043E\u043B\u043E\u043D\u043A\u0443",
    unpinColumn: "\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C",
    pinnedColumn: "\u0417\u0430\u043A\u0440\u0435\u043F\u043B\u0451\u043D\u043D\u0430\u044F \u043A\u043E\u043B\u043E\u043D\u043A\u0430",
    pinnedColumnHint: "\u041E\u043D\u0430 \u0438 \u043A\u043E\u043B\u043E\u043D\u043A\u0438 \u043F\u0440\u0430\u0432\u0435\u0435 \u0441\u0442\u043E\u044F\u0442 \u0440\u043E\u0432\u043D\u043E; \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043B\u0435\u0432\u0435\u0435 \u043F\u0440\u0438\u043B\u0435\u0433\u0430\u044E\u0442 \u043A \u043D\u0438\u043C.",
    pinAuto: "\u0410\u0432\u0442\u043E",
    listWidthReset: "\u041F\u043E\u0442\u044F\u043D\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0448\u0438\u0440\u0438\u043D\u0443; \u0434\u0432\u043E\u0439\u043D\u043E\u0439 \u0449\u0435\u043B\u0447\u043E\u043A \u2014 \u043F\u043E \u0441\u0430\u043C\u043E\u043C\u0443 \u0434\u043B\u0438\u043D\u043D\u043E\u043C\u0443",
    groupLines: "\u041B\u0438\u043D\u0438\u044F \u0446\u0432\u0435\u0442\u0430 \u0433\u0440\u0443\u043F\u043F\u044B",
    verticalLines: "\u0412\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u043B\u0438\u043D\u0438\u0438",
    boardSubItems: "\u041F\u043E\u0434\u044D\u043B\u0435\u043C\u0435\u043D\u0442\u044B",
    boardSubItemsCard: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
    boardSubItemsFlat: "\u041F\u043B\u043E\u0441\u043A\u0438\u0439 \u0441\u043F\u0438\u0441\u043E\u043A",
    boardSubItemsOff: "\u0412\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E",
    subItemsCount: {
      one: "{count} \u043F\u043E\u0434\u044D\u043B\u0435\u043C\u0435\u043D\u0442",
      few: "{count} \u043F\u043E\u0434\u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430",
      many: "{count} \u043F\u043E\u0434\u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432",
      other: "{count} \u043F\u043E\u0434\u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430"
    },
    subGroupBy: "\u0412\u0442\u043E\u0440\u0430\u044F \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0430",
    alignColumns: "\u0420\u043E\u0432\u043D\u044B\u0435 \u0441\u0442\u043E\u043B\u0431\u0446\u044B",
    phoneTwoLines: "\u0412 \u0434\u0432\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0435",
    repeatNone: "\u041D\u0435 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C",
    repeatAfterDone: "\u041F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F",
    repeatInterval: "\u041A\u0430\u0436\u0434\u044B\u0435",
    repeatDaysAfter: "\u0414\u043D\u0435\u0439 \u043F\u043E\u0441\u043B\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F",
    repeatDueDay: "\u0412 \u0434\u0435\u043D\u044C \u0441\u0440\u043E\u043A\u0430",
    repeatSettings: "\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043F\u043E\u0432\u0442\u043E\u0440\u0430",
    repeatWeekdays: "\u0414\u043D\u0438 \u043D\u0435\u0434\u0435\u043B\u0438",
    repeatMonthlyOn: "\u0414\u0435\u043D\u044C \u043C\u0435\u0441\u044F\u0446\u0430",
    repeatDoneNote: "\u041F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u043E: \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E {done}, \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0441\u0440\u043E\u043A \u2014 {next}",
    undoAction: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C",
    swipeDone: "\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E",
    swipeUndone: "\u041D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E",
    swipeDoneNotice: "\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E: \xAB{title}\xBB",
    swipeUndoneNotice: "\u0421\u043D\u043E\u0432\u0430 \u043D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043E: \xAB{title}\xBB",
    dateClear: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C",
    datePick: "\u0414\u0440\u0443\u0433\u0430\u044F \u0434\u0430\u0442\u0430\u2026",
    swipeDateNotice: "{field}: {value}",
    swipeDateCleared: "{field}: \u043E\u0447\u0438\u0449\u0435\u043D\u043E",
    quickAddTitle: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043E\u0434\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439",
    quickAddCommand: "\u0411\u0430\u0437\u044B \u2014 \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u043E\u0434\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439",
    quickAddButton: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043E\u0434\u043D\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439",
    quickAddPlaceholder: "\u041A\u0443\u043F\u0438\u0442\u044C \u0444\u0438\u043B\u044C\u0442\u0440 \u0437\u0430\u0432\u0442\u0440\u0430 !\u0432\u044B\u0441\u043E\u043A\u0438\u0439 #\u0420\u0435\u043C\u043E\u043D\u0442",
    quickAddPlaceholderPhone: "\u041A\u0443\u043F\u0438\u0442\u044C \u0444\u0438\u043B\u044C\u0442\u0440 \u0437\u0430\u0432\u0442\u0440\u0430",
    quickAddHint: "\u0414\u0430\u0442\u0430 (\u0437\u0430\u0432\u0442\u0440\u0430, \u0432 \u043F\u044F\u0442\u043D\u0438\u0446\u0443, \u0447\u0435\u0440\u0435\u0437 3 \u0434\u043D\u044F, 25.10), !\u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 (!\u0432\u044B\u0441\u043E\u043A\u0438\u0439, !1\u2013!4), #\u043F\u0440\u043E\u0435\u043A\u0442 \u2014 \u0431\u0435\u0440\u0443\u0442\u0441\u044F \u0438\u0437 \u0441\u0442\u0440\u043E\u043A\u0438.",
    quickAddCreate: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C",
    quickAddNoProject: "\u041F\u0440\u043E\u0435\u043A\u0442 {word} \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D: \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0432 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0438",
    quickAddDone: "\u0417\u0430\u0434\u0430\u0447\u0430 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0430: {title}",
    quickAddNoBase: "\u0411\u0430\u0437\u044B \u0437\u0430\u0434\u0430\u0447 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442: \u0441\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0435\u0451 \u0432 \xAB\u041D\u043E\u0432\u0430\u044F \u0431\u0430\u0437\u0430\xBB \u2192 \xAB\u0417\u0430\u0434\u0430\u0447\u0438\xBB.",
    pageTabAddExisting: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0443\u044E \u0437\u0430\u043F\u0438\u0441\u044C",
    pageTabAddExistingTask: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0443\u044E \u0437\u0430\u0434\u0430\u0447\u0443",
    pageTabStampFailed: "\u0421\u0432\u044F\u0437\u0430\u043D\u043D\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B. \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    pageTabHistoryFailed: "\u0417\u0430\u043F\u0438\u0441\u044C \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0430. \u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u0434\u043B\u044F \u043E\u0442\u043C\u0435\u043D\u044B \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    pageTabLinkPartial: "\u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E \u0437\u0430\u043F\u0438\u0441\u0435\u0439: {count} \u0438\u0437 {total}. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043C\u0435\u043D\u044E, \u0447\u0442\u043E\u0431\u044B \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043E\u0441\u0442\u0430\u0432\u0448\u0438\u0435\u0441\u044F.",
    pageTabLinkChanged: "\u0412\u0438\u0434 \u0438\u043B\u0438 \u0441\u0432\u044F\u0437\u044C \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C.",
    pageTabLinkFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043C\u0435\u043D\u044E \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u0438 \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.",
    pageTabLinkOnly: "\u0411\u0443\u0434\u0435\u0442 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u0432\u044F\u0437\u044C \u0441 \u044D\u0442\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435\u0439.",
    pageTabLinkSets: "\u0423 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0445 \u0437\u0430\u043F\u0438\u0441\u0435\u0439 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u0441\u0432\u044F\u0437\u044C \u0441 \u044D\u0442\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435\u0439 \u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F:",
    migrationPutOff: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441 \u0431\u0430\u0437 \u043F\u0440\u043E\u0431\u044B \u043E\u0442\u043B\u043E\u0436\u0435\u043D, \u043F\u043E\u043A\u0430 Obsidian \u043D\u0435 \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u0442 \u0438\u043D\u0434\u0435\u043A\u0441\u0430\u0446\u0438\u044E: \u043E\u043D \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u0441\u044F \u043F\u0440\u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u0437\u0430\u043F\u0443\u0441\u043A\u0435.",
    linkResolverStuck: "Obsidian \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u043B \u0440\u0430\u0437\u0431\u0438\u0440\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0438 (\u0441\u0431\u043E\u0439 \u0432\u043D\u0443\u0442\u0440\u0438 Obsidian): \u043F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435 \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u0438\u0442 \u0441\u0441\u044B\u043B\u043A\u0438, \u043F\u0435\u0440\u0435\u043D\u043E\u0441 \u0431\u0430\u0437 \u043F\u0440\u043E\u0431\u044B \u0436\u0434\u0451\u0442. \u041F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0435 Obsidian.",
    deleteProgress: "\u041F\u0435\u0440\u0435\u043C\u0435\u0449\u0430\u044E \xAB{name}\xBB \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443: {done} \u0438\u0437 {total}",
    cleanStray: "\u041D\u0435 \u043F\u0440\u0438\u043D\u0430\u0434\u043B\u0435\u0436\u0438\u0442 \u043D\u0438 \u043E\u0434\u043D\u043E\u0439 \u0431\u0430\u0437\u0435: {path}",
    strayBaseRemoved: "\u0411\u0430\u0437\u0430 \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u0430: \u043F\u0443\u0441\u0442\u043E\u0439 \u0444\u0430\u0439\u043B, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 Obsidian \u0441\u043E\u0437\u0434\u0430\u043B \u043F\u043E \u0441\u0441\u044B\u043B\u043A\u0435, \u0443\u0431\u0440\u0430\u043D.",
    massRenameProgress: "\u041F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0435 \xAB{from}\xBB \u0432 \xAB{to}\xBB: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    massDeleteProgress: "\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \xAB{name}\xBB: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    propDeleted: {
      one: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F\u043C\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F\u043C\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F\u043C\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u043E \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F\u043C\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    editProperty: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    deleteProperty: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    duplicateProperty: "\u0414\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    insertLeft: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u043B\u0435\u0432\u0430",
    insertRight: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u043F\u0440\u0430\u0432\u0430",
    freezeUpTo: "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0434\u043E \u044D\u0442\u043E\u0433\u043E \u0441\u0442\u043E\u043B\u0431\u0446\u0430",
    unfreezeColumns: "\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0441\u0442\u043E\u043B\u0431\u0446\u044B",
    massDuplicateProgress: "\u041A\u043E\u043F\u0438\u0440\u0443\u044E \xAB{field}\xBB: {done} \u0438\u0437 {total}",
    massDuplicated: {
      one: "\xAB{field}\xBB \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435",
      few: "\xAB{field}\xBB \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
      many: "\xAB{field}\xBB \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439",
      other: "\xAB{field}\xBB \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F"
    },
    deletePropTitle: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB?",
    deletePropText: {
      one: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0438 \u0435\u0433\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0438\u0437 \u0431\u0430\u0437\u044B. \u042D\u0442\u043E \u0431\u0435\u0437\u0432\u043E\u0437\u0432\u0440\u0430\u0442\u043D\u043E.",
      few: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0438 \u0435\u0433\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0438\u0437 \u0431\u0430\u0437\u044B. \u042D\u0442\u043E \u0431\u0435\u0437\u0432\u043E\u0437\u0432\u0440\u0430\u0442\u043D\u043E.",
      many: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0438 \u0435\u0433\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0438\u0437 \u0431\u0430\u0437\u044B. \u042D\u0442\u043E \u0431\u0435\u0437\u0432\u043E\u0437\u0432\u0440\u0430\u0442\u043D\u043E.",
      other: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0438 \u0435\u0433\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0438\u0437 \u0431\u0430\u0437\u044B. \u042D\u0442\u043E \u0431\u0435\u0437\u0432\u043E\u0437\u0432\u0440\u0430\u0442\u043D\u043E."
    },
    deletePropShown: "\u041E\u043D\u043E \u0443\u0439\u0434\u0451\u0442 \u0438 \u0438\u0437 \u0431\u0430\u0437\u044B \xAB{base}\xBB, \u0433\u0434\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u043E \u043A\u0430\u043A \xAB{field}\xBB.",
    deletePropButton: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0431\u0435\u0437\u0432\u043E\u0437\u0432\u0440\u0430\u0442\u043D\u043E",
    massMergeProgress: "\u041E\u0431\u044A\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \xAB{from}\xBB \u0441 \xAB{to}\xBB: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    massTypeProgress: "\u0421\u043C\u0435\u043D\u0430 \u0442\u0438\u043F\u0430 \xAB{field}\xBB: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    massTagsProgress: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441 \xAB{field}\xBB \u0432 \u043C\u0435\u0442\u043A\u0438: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    templatesFor: "\u0428\u0430\u0431\u043B\u043E\u043D\u044B \u0434\u043B\u044F \xAB{base}\xBB",
    templatesButton: "\u0428\u0430\u0431\u043B\u043E\u043D\u044B",
    newTemplate: "\u041D\u043E\u0432\u044B\u0439 \u0448\u0430\u0431\u043B\u043E\u043D",
    templateDefault: "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    templateSetDefault: "\u0421\u0434\u0435\u043B\u0430\u0442\u044C \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    templateEdit: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C",
    templateDuplicate: "\u0414\u0443\u0431\u043B\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    templateDelete: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    templateRepeat: "\u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C\u2026",
    templateCopyName: "{name} 2",
    templateBanner: "\u0412\u044B \u043F\u0440\u0430\u0432\u0438\u0442\u0435 \u0448\u0430\u0431\u043B\u043E\u043D \u0431\u0430\u0437\u044B \xAB{base}\xBB \u2014 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u0441\u0430\u043C\u0438",
    templateNoRepeat: "\u041D\u0435 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u0435\u0442\u0441\u044F",
    cadenceTitle: "\u041F\u043E\u0432\u0442\u043E\u0440",
    cadenceEvery: "\u041A\u0430\u0436\u0434\u044B\u0435",
    cadenceDays: "\u0434\u043D.",
    cadenceWeeks: "\u043D\u0435\u0434.",
    cadenceMonths: "\u043C\u0435\u0441.",
    cadenceYears: "\u0433.",
    cadenceMonthDay: "\u0427\u0438\u0441\u043B\u043E",
    cadenceLastDay: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u0434\u0435\u043D\u044C",
    cadenceAt: "\u0412\u0440\u0435\u043C\u044F",
    cadenceMidnight: "\u043E\u043A\u043E\u043B\u043E \u043F\u043E\u043B\u0443\u043D\u043E\u0447\u0438",
    cadenceFrom: "\u041D\u0430\u0447\u0430\u043B\u043E",
    cadenceUntil: "\u041A\u043E\u043D\u0435\u0446",
    cadenceNever: "\u043D\u0438\u043A\u043E\u0433\u0434\u0430",
    cadenceCancel: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u043E\u0432\u0442\u043E\u0440",
    cadenceNext: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0440\u0430\u0437: {when}",
    cadenceEnded: "\u0421\u0435\u0440\u0438\u044F \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u043B\u0430\u0441\u044C",
    cadenceDatePlaceholder: "\u0413\u0413\u0413\u0413-\u041C\u041C-\u0414\u0414",
    cadenceTimePlaceholder: "\u0427\u0427:\u041C\u041C",
    massRepeatProgress: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441 \xAB{field}\xBB \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    massLabelsProgress: "\u041F\u0435\u0440\u0435\u043D\u043E\u0441 \u043C\u0435\u0442\u043E\u043A \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    optionSets: "\u0413\u0440\u0443\u043F\u043F\u044B \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432",
    noOptionSets: "\u0413\u0440\u0443\u043F\u043F \u043D\u0435\u0442 \u2014 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043E\u0434\u043D\u0438\u043C \u0441\u043F\u0438\u0441\u043A\u043E\u043C",
    newOptionSet: "\u041D\u043E\u0432\u0430\u044F \u0433\u0440\u0443\u043F\u043F\u0430",
    optionSetOne: "\u0422\u043E\u043B\u044C\u043A\u043E \u043E\u0434\u043D\u0430 \u0438\u0437 \u0433\u0440\u0443\u043F\u043F\u044B",
    optionSetOneDesc: "\u0412\u0442\u043E\u0440\u043E\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u0438\u0437 \u0433\u0440\u0443\u043F\u043F\u044B \u0437\u0430\u043C\u0435\u043D\u044F\u0435\u0442 \u043F\u0435\u0440\u0432\u044B\u0439",
    optionSet: "\u0413\u0440\u0443\u043F\u043F\u0430",
    optionSetNone: "\u0411\u0435\u0437 \u0433\u0440\u0443\u043F\u043F\u044B",
    deleteOptionSet: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0433\u0440\u0443\u043F\u043F\u0443",
    optionNameTaken: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442 \xAB{name}\xBB \u0443\u0436\u0435 \u0435\u0441\u0442\u044C",
    optionSetTaken: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB{name}\xBB \u0443\u0436\u0435 \u0435\u0441\u0442\u044C",
    massUndoProgress: "\u041E\u0442\u043C\u0435\u043D\u0430: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    massRenamed: {
      one: "\xAB{from}\xBB \u043F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D \u0432 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\xAB{from}\xBB \u043F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D \u0432 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\xAB{from}\xBB \u043F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D \u0432 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\xAB{from}\xBB \u043F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D \u0432 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massDeleted: {
      one: "\xAB{name}\xBB \u0443\u0431\u0440\u0430\u043D \u0438\u0437 {count} \u0441\u0442\u0440\u043E\u043A\u0438",
      few: "\xAB{name}\xBB \u0443\u0431\u0440\u0430\u043D \u0438\u0437 {count} \u0441\u0442\u0440\u043E\u043A",
      many: "\xAB{name}\xBB \u0443\u0431\u0440\u0430\u043D \u0438\u0437 {count} \u0441\u0442\u0440\u043E\u043A",
      other: "\xAB{name}\xBB \u0443\u0431\u0440\u0430\u043D \u0438\u0437 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massMerged: {
      one: "\xAB{from}\xBB \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0451\u043D \u0441 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\xAB{from}\xBB \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0451\u043D \u0441 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\xAB{from}\xBB \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0451\u043D \u0441 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\xAB{from}\xBB \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0451\u043D \u0441 \xAB{to}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massRetyped: {
      one: "\u0422\u0438\u043F \xAB{field}\xBB \u0441\u043C\u0435\u043D\u0451\u043D, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043F\u0440\u0435\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u043E",
      few: "\u0422\u0438\u043F \xAB{field}\xBB \u0441\u043C\u0435\u043D\u0451\u043D, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043F\u0440\u0435\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u044B",
      many: "\u0422\u0438\u043F \xAB{field}\xBB \u0441\u043C\u0435\u043D\u0451\u043D, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439 \u043F\u0440\u0435\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u043E",
      other: "\u0422\u0438\u043F \xAB{field}\xBB \u0441\u043C\u0435\u043D\u0451\u043D, {count} \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043F\u0440\u0435\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u044B"
    },
    massToTags: {
      one: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u043C\u0435\u0442\u043A\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u043C\u0435\u0442\u043A\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u043C\u0435\u0442\u043A\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u043C\u0435\u0442\u043A\u0438 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massFromTags: {
      one: "\u041C\u0435\u0442\u043A\u0438 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\u041C\u0435\u0442\u043A\u0438 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\u041C\u0435\u0442\u043A\u0438 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\u041C\u0435\u0442\u043A\u0438 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u044B \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massToTemplates: {
      one: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C: {count} \u0441\u0442\u0440\u043E\u043A\u0430",
      few: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C: {count} \u0441\u0442\u0440\u043E\u043A\u0438",
      many: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C: {count} \u0441\u0442\u0440\u043E\u043A",
      other: "\xAB{field}\xBB \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C: {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    repeatNotMoved: {
      one: "\u0412 \u0431\u0430\u0437\u0435 \xAB{base}\xBB {count} \u0441\u0442\u0440\u043E\u043A\u0430 \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B: {rows}. \u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043E\u0441\u0442\u0430\u043B\u043E\u0441\u044C \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB: \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0431\u0430\u0437\u0443 \xAB{base}\xBB, \u043D\u0430\u0439\u0434\u0438\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0443 \u043F\u043E \u0441\u0442\u043E\u043B\u0431\u0446\u0443 \xAB{field}\xBB \u0438 \u0437\u0430\u0434\u0430\u0439\u0442\u0435 \u043F\u043E\u0432\u0442\u043E\u0440 \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u043C (\xAB\u041D\u043E\u0432\u0430\u044F \u02C5\xBB \u2192 \u0448\u0430\u0431\u043B\u043E\u043D \u2192 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\xBB).",
      few: "\u0412 \u0431\u0430\u0437\u0435 \xAB{base}\xBB {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B: {rows}. \u0417\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB: \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0431\u0430\u0437\u0443 \xAB{base}\xBB, \u043D\u0430\u0439\u0434\u0438\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E \u0441\u0442\u043E\u043B\u0431\u0446\u0443 \xAB{field}\xBB \u0438 \u0437\u0430\u0434\u0430\u0439\u0442\u0435 \u043F\u043E\u0432\u0442\u043E\u0440 \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u043C (\xAB\u041D\u043E\u0432\u0430\u044F \u02C5\xBB \u2192 \u0448\u0430\u0431\u043B\u043E\u043D \u2192 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\xBB).",
      many: "\u0412 \u0431\u0430\u0437\u0435 \xAB{base}\xBB {count} \u0441\u0442\u0440\u043E\u043A \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B: {rows}. \u0417\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB: \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0431\u0430\u0437\u0443 \xAB{base}\xBB, \u043D\u0430\u0439\u0434\u0438\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E \u0441\u0442\u043E\u043B\u0431\u0446\u0443 \xAB{field}\xBB \u0438 \u0437\u0430\u0434\u0430\u0439\u0442\u0435 \u043F\u043E\u0432\u0442\u043E\u0440 \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u043C (\xAB\u041D\u043E\u0432\u0430\u044F \u02C5\xBB \u2192 \u0448\u0430\u0431\u043B\u043E\u043D \u2192 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\xBB).",
      other: "\u0412 \u0431\u0430\u0437\u0435 \xAB{base}\xBB {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B: {rows}. \u0417\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u0432 \u043F\u043E\u043B\u0435 \xAB{field}\xBB: \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0431\u0430\u0437\u0443 \xAB{base}\xBB, \u043D\u0430\u0439\u0434\u0438\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E \u0441\u0442\u043E\u043B\u0431\u0446\u0443 \xAB{field}\xBB \u0438 \u0437\u0430\u0434\u0430\u0439\u0442\u0435 \u043F\u043E\u0432\u0442\u043E\u0440 \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u043C (\xAB\u041D\u043E\u0432\u0430\u044F \u02C5\xBB \u2192 \u0448\u0430\u0431\u043B\u043E\u043D \u2192 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\xBB)."
    },
    massUndone: {
      one: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massRedone: {
      one: "\u0421\u0434\u0435\u043B\u0430\u043D\u043E \u0441\u043D\u043E\u0432\u0430 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0435",
      few: "\u0421\u0434\u0435\u043B\u0430\u043D\u043E \u0441\u043D\u043E\u0432\u0430 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      many: "\u0421\u0434\u0435\u043B\u0430\u043D\u043E \u0441\u043D\u043E\u0432\u0430 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0430\u0445",
      other: "\u0421\u0434\u0435\u043B\u0430\u043D\u043E \u0441\u043D\u043E\u0432\u0430 \u0432 {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    massRedoProgress: "\u041F\u043E\u0432\u0442\u043E\u0440: {done} \u0438\u0437 {total} \u0441\u0442\u0440\u043E\u043A",
    propDeletedNoUndo: "\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \xAB{name}\xBB \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043D\u0435\u043B\u044C\u0437\u044F",
    massSkipped: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0443 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043C\u0435\u043D\u044F\u043B\u0438 \u2014 \u043E\u043D\u0430 \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u043A\u0430\u043A \u0435\u0441\u0442\u044C",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043C\u0435\u043D\u044F\u043B\u0438 \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u043A\u0430\u043A \u0435\u0441\u0442\u044C",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043C\u0435\u043D\u044F\u043B\u0438 \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u043A\u0430\u043A \u0435\u0441\u0442\u044C",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043C\u0435\u043D\u044F\u043B\u0438 \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043B\u0438\u0441\u044C \u043A\u0430\u043A \u0435\u0441\u0442\u044C"
    },
    massFailed: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0430 \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u0430 \u2014 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u044B \u2014 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u044B \u2014 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u044B \u2014 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438"
    },
    optionRenameConflict: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0438\u043B\u0438 \u0437\u0430\u043F\u0438\u0441\u044C \u0441 \u044D\u0442\u0438\u043C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u043C \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C. \u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442 \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435.",
    massBusy: "\u0418\u0434\u0451\u0442 \u0434\u0440\u0443\u0433\u0430\u044F \u043C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u043F\u0440\u0430\u0432\u043A\u0430 \u2014 \u0434\u043E\u0436\u0434\u0438\u0442\u0435\u0441\u044C \u0435\u0451 \u043A\u043E\u043D\u0446\u0430.",
    fieldDefault: "\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    defaultToday: "\u0421\u0435\u0433\u043E\u0434\u043D\u044F",
    defaultChecked: "\u041E\u0442\u043C\u0435\u0447\u0435\u043D",
    deleteRowsTitle: {
      one: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C {count} \u0441\u0442\u0440\u043E\u043A\u0443?",
      few: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C {count} \u0441\u0442\u0440\u043E\u043A\u0438?",
      many: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C {count} \u0441\u0442\u0440\u043E\u043A?",
      other: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C {count} \u0441\u0442\u0440\u043E\u043A\u0438?"
    },
    deleteRowsText: {
      one: "\u0421\u0442\u0440\u043E\u043A\u0430 \u0443\u0439\u0434\u0451\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0441\u0432\u043E\u0438\u043C\u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F\u043C\u0438.",
      few: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0443\u0439\u0434\u0443\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0441\u0432\u043E\u0438\u043C\u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F\u043C\u0438.",
      many: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0443\u0439\u0434\u0443\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0441\u0432\u043E\u0438\u043C\u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F\u043C\u0438.",
      other: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0443\u0439\u0434\u0443\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441\u043E \u0441\u0432\u043E\u0438\u043C\u0438 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F\u043C\u0438."
    },
    deleteRowsButton: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    rowsDeleted: {
      one: "\u0423\u0434\u0430\u043B\u0435\u043D\u0430 {count} \u0441\u0442\u0440\u043E\u043A\u0430",
      few: "\u0423\u0434\u0430\u043B\u0435\u043D\u043E {count} \u0441\u0442\u0440\u043E\u043A\u0438",
      many: "\u0423\u0434\u0430\u043B\u0435\u043D\u043E {count} \u0441\u0442\u0440\u043E\u043A",
      other: "\u0423\u0434\u0430\u043B\u0435\u043D\u043E {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    rowsRestored: {
      one: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u0430 {count} \u0441\u0442\u0440\u043E\u043A\u0430",
      few: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u043E {count} \u0441\u0442\u0440\u043E\u043A\u0438",
      many: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u043E {count} \u0441\u0442\u0440\u043E\u043A",
      other: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u043E {count} \u0441\u0442\u0440\u043E\u043A\u0438"
    },
    rowsNotRestored: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0443 \u043D\u0435 \u0432\u0435\u0440\u043D\u0443\u0442\u044C: \u0435\u0451 \u043C\u0435\u0441\u0442\u043E \u0437\u0430\u043D\u044F\u0442\u043E \u0438\u043B\u0438 \u0435\u0451 \u0443\u0436\u0435 \u043D\u0435\u0442",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u0432\u0435\u0440\u043D\u0443\u0442\u044C: \u0438\u0445 \u043C\u0435\u0441\u0442\u043E \u0437\u0430\u043D\u044F\u0442\u043E \u0438\u043B\u0438 \u0438\u0445 \u0443\u0436\u0435 \u043D\u0435\u0442",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u043D\u0435 \u0432\u0435\u0440\u043D\u0443\u0442\u044C: \u0438\u0445 \u043C\u0435\u0441\u0442\u043E \u0437\u0430\u043D\u044F\u0442\u043E \u0438\u043B\u0438 \u0438\u0445 \u0443\u0436\u0435 \u043D\u0435\u0442",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u0432\u0435\u0440\u043D\u0443\u0442\u044C: \u0438\u0445 \u043C\u0435\u0441\u0442\u043E \u0437\u0430\u043D\u044F\u0442\u043E \u0438\u043B\u0438 \u0438\u0445 \u0443\u0436\u0435 \u043D\u0435\u0442"
    },
    rowDeleteFailed: "\u0421\u0442\u0440\u043E\u043A\u0430 \u043D\u0435 \u0443\u0434\u0430\u043B\u0435\u043D\u0430: {error}",
    lockBase: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0431\u0430\u0437\u0443 \u043E\u0442 \u043F\u0440\u0430\u0432\u043A\u0438",
    unlockBase: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0431\u0430\u0437\u0443 \u0434\u043B\u044F \u043F\u0440\u0430\u0432\u043A\u0438",
    structureLockedNotice: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0431\u0430\u0437\u044B \u0437\u0430\u0449\u0438\u0449\u0435\u043D\u044B. \u0414\u0430\u043D\u043D\u044B\u0435 \u043C\u043E\u0436\u043D\u043E \u043C\u0435\u043D\u044F\u0442\u044C.",
    baseLockedNotice: "\u0411\u0430\u0437\u0430 \u0437\u0430\u043A\u0440\u044B\u0442\u0430 \u043E\u0442 \u043F\u0440\u0430\u0432\u043A\u0438. \u041E\u0442\u043A\u0440\u044B\u0442\u044C \u2014 \u0432 \u043C\u0435\u043D\u044E \u0431\u0430\u0437\u044B.",
    baseLockedMark: "\u0411\u0430\u0437\u0430 \u0437\u0430\u043A\u0440\u044B\u0442\u0430 \u043E\u0442 \u043F\u0440\u0430\u0432\u043A\u0438",
    tplTaskCount: "\u0427\u0438\u0441\u043B\u043E \u0437\u0430\u0434\u0430\u0447",
    cardTaskCount: {
      one: "{count} \u0437\u0430\u0434\u0430\u0447\u0430",
      few: "{count} \u0437\u0430\u0434\u0430\u0447\u0438",
      many: "{count} \u0437\u0430\u0434\u0430\u0447",
      other: "{count} \u0437\u0430\u0434\u0430\u0447\u0438"
    },
    undoFailed: "\u041D\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u043E\u0441\u044C \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C: {error}",
    nothingToUndo: "\u0412 \u0431\u0430\u0437\u0430\u0445 \u043D\u0435\u0447\u0435\u0433\u043E \u043E\u0442\u043C\u0435\u043D\u044F\u0442\u044C",
    nothingToRedo: "\u0412 \u0431\u0430\u0437\u0430\u0445 \u043D\u0435\u0447\u0435\u0433\u043E \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C",
    rowsMoved: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0430 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0430 \u0432 \xAB{base}\xBB",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u044B \u0432 \xAB{base}\xBB",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E \u0432 \xAB{base}\xBB",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E \u0432 \xAB{base}\xBB"
    },
    rowsNotMoved: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0430 \u043D\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0430: \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u044B: \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u043D\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E: \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E: \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438"
    },
    moveToPlaceholder: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432 \u0431\u0430\u0437\u0443\u2026",
    moveToEmpty: "\u0414\u0440\u0443\u0433\u0438\u0445 \u0431\u0430\u0437 \u043D\u0435\u0442",
    moveTo: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u2026",
    openRowButton: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C",
    rowsChosen: {
      one: "\u0412\u044B\u0431\u0440\u0430\u043D\u043E: {count}",
      few: "\u0412\u044B\u0431\u0440\u0430\u043D\u043E: {count}",
      many: "\u0412\u044B\u0431\u0440\u0430\u043D\u043E: {count}",
      other: "\u0412\u044B\u0431\u0440\u0430\u043D\u043E: {count}"
    },
    resultCount: {
      one: "{count} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442",
      few: "{count} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0430",
      many: "{count} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u043E\u0432",
      other: "{count} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0430"
    },
    editPropertyOfAll: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    clearChoice: "\u0421\u043D\u044F\u0442\u044C \u0432\u044B\u0431\u043E\u0440 (Esc)",
    sortedNoReorder: "\u0412\u0438\u0434 \u043E\u0442\u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D: \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u0437\u0430\u0434\u0430\u0451\u0442 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430. \u0427\u0442\u043E\u0431\u044B \u0440\u0430\u0441\u0441\u0442\u0430\u0432\u043B\u044F\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 \u0440\u0443\u043A\u0430\u043C\u0438, \u0443\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443.",
    rowDropSortTitle: "\u0423\u0431\u0440\u0430\u0442\u044C \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443 \u0438 \u043F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C?",
    rowDropSortBody: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u043A \u0440\u0443\u0447\u043D\u043E\u043C\u0443 \u043F\u043E\u0440\u044F\u0434\u043A\u0443. \u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u0431\u0443\u0434\u0435\u0442 \u0443\u0431\u0440\u0430\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u044D\u0442\u043E\u043C \u0432\u0438\u0434\u0435:",
    rowDropSortApply: "\u0423\u0431\u0440\u0430\u0442\u044C \u0438 \u043F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C",
    rowDropSortLocked: "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u0437\u0430\u0434\u0430\u0451\u0442 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430. \u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u044D\u0442\u043E\u0433\u043E \u0432\u0438\u0434\u0430 \u0437\u0430\u0449\u0438\u0449\u0435\u043D\u044B.",
    rowDropChanged: "\u0412\u0438\u0434 \u0438\u043B\u0438 \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C. \u041D\u0430\u0447\u043D\u0438\u0442\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u0437\u0430\u043D\u043E\u0432\u043E.",
    rowDropContext: "\u0417\u0434\u0435\u0441\u044C \u043D\u0435\u043B\u044C\u0437\u044F \u0437\u0430\u0434\u0430\u0442\u044C \u0440\u0443\u0447\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E: \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0441\u0442\u0440\u043E\u043A \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u0435\u0442\u0441\u044F \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0441\u0442\u044C\u044E.",
    showAllValues: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0441\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    mobileViews: "\u0412\u0438\u0434\u044B",
    manageView: "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0432\u0438\u0434\u0430",
    mobileActions: "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F",
    mobileResults: "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B",
    resultsLimit: "\u041E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u0430 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u043E\u0432",
    resultsLimitExample: "\u041D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 10",
    resultsShowAll: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0441\u0435",
    resultsShowAllCount: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0441\u0435 ({count})",
    resultsCopy: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432 \u0431\u0443\u0444\u0435\u0440 \u043E\u0431\u043C\u0435\u043D\u0430",
    mobileRowSelection: "\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438",
    mobileCreate: "\u0421\u043E\u0437\u0434\u0430\u043D\u0438\u0435",
    mobileDone: "\u0413\u043E\u0442\u043E\u0432\u043E",
    rowDropSortFirst: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0443\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443",
    rowDropSortFirstBody: "\u0427\u0442\u043E\u0431\u044B \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u0441\u0442\u0440\u043E\u043A, \u0443\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445. \u041C\u0435\u0441\u0442\u043E \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F, \u043F\u043E\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0442 \u044D\u0442\u043E\u0442 \u0432\u0438\u0434.",
    rowDropSortOpen: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0443",
    rowDropMoveTitle: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443?",
    rowDropMoveTitleMany: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C {count} \u0441\u0442\u0440\u043E\u043A?",
    rowDropMoveBody: "\u041E\u0442\u043C\u0435\u043D\u0430 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0432\u0435\u0440\u043D\u0451\u0442 \u043F\u0440\u0435\u0436\u043D\u0435\u0435 \u043C\u0435\u0441\u0442\u043E. \u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u043E\u0439.",
    rowDropMoveApply: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C",
    rowDropMoved: "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u0441\u0442\u0440\u043E\u043A \u0438\u0437\u043C\u0435\u043D\u0451\u043D.",
    rowDropSortStillOn: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u041F\u0435\u0440\u0435\u043D\u043E\u0441 \u043D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D.",
    rowDropSortNotSaved: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u0435\u0449\u0451 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F",
    rowDropSortRetryBody: "\u0421\u0442\u0440\u043E\u043A\u0438 \u043D\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u044B. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0441\u043D\u043E\u0432\u0430, \u043A\u043E\u0433\u0434\u0430 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F.",
    rowDropSortRetry: "\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u043D\u043E\u0432\u0430",
    rowDropBefore: "\u041F\u0435\u0440\u0435\u0434 \u0441\u0442\u0440\u043E\u043A\u043E\u0439 \xAB{row}\xBB",
    rowDropAfter: "\u041F\u043E\u0441\u043B\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \xAB{row}\xBB",
    rowDropInto: "\u0412 \u0433\u0440\u0443\u043F\u043F\u0443 \xAB{group}\xBB",
    rowDropRecovered: "\u041E\u0441\u0442\u0430\u0432\u0448\u0438\u0435\u0441\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u0443\u0434\u0430\u0447\u043D\u043E\u0433\u043E \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u044F \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u044B.",
    rowDropPartial: "\u041F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0438\u043B\u0438 \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C. \u041A\u043E\u043C\u0430\u043D\u0434\u0430 \xAB\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C\xBB \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u043E\u0441\u0442\u0430\u0432\u0448\u0438\u0445\u0441\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0439.",
    chooseAllRows: "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0432\u0441\u0435 \u0441\u0442\u0440\u043E\u043A\u0438",
    chooseRow: "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443 (Shift \u2014 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D)",
    dragRowTip: "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u044C; \u0449\u0435\u043B\u0447\u043E\u043A \u2014 \u043C\u0435\u043D\u044E",
    editRowButton: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C",
    listDensity: "\u041F\u043B\u043E\u0442\u043D\u043E\u0441\u0442\u044C",
    listHoverReveal: "\u0420\u0430\u0441\u043A\u0440\u044B\u0432\u0430\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u043F\u0440\u0438 \u043D\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u0438",
    densityCompact: "\u041A\u043E\u043C\u043F\u0430\u043A\u0442\u043D\u043E",
    densityMedium: "\u0421\u0440\u0435\u0434\u043D\u0435",
    densitySpacious: "\u041F\u0440\u043E\u0441\u0442\u043E\u0440\u043D\u043E",
    deleteChosen: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    findStatus: "\u041D\u0430\u0439\u0442\u0438 \u0441\u0442\u0430\u0442\u0443\u0441",
    noStatusFound: "\u0422\u0430\u043A\u043E\u0433\u043E \u0441\u0442\u0430\u0442\u0443\u0441\u0430 \u043D\u0435\u0442",
    wordYes: "\u0434\u0430",
    wordNo: "\u043D\u0435\u0442",
    wordTrue: "\u0438\u0441\u0442\u0438\u043D\u0430",
    backupTags: "\xAB\u0422\u0435\u0433\u0438\xBB \u0441\u0442\u0430\u043D\u043E\u0432\u044F\u0442\u0441\u044F \xAB\u041C\u0435\u0442\u043A\u0430\u043C\u0438\xBB \u0432 \u0431\u0430\u0437\u0435 \xAB{base}\xBB",
    backupRepeat: "\xAB\u041F\u043E\u0432\u0442\u043E\u0440\xBB \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0448\u0430\u0431\u043B\u043E\u043D\u0430\u043C\u0438 \u0432 \u0431\u0430\u0437\u0435 \xAB{base}\xBB",
    backupPeople: "\u041B\u044E\u0434\u0438 \u0438\u0437 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432 \u043F\u043E\u043B\u0435\u0439 \u0441 \u043B\u044E\u0434\u044C\u043C\u0438",
    backupCreated: "\u0414\u0430\u0442\u0430 \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u044F \u0431\u0430\u0437\u044B \xAB{base}\xBB",
    backupCopy: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u0430\u044F \u043F\u0430\u043F\u043A\u0430 \u0431\u0430\u0437\u044B \xAB{folder}\xBB \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u0441\u0432\u043E\u0439 \u043D\u043E\u043C\u0435\u0440",
    backupDeleteProperty: "\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \xAB{name}\xBB \u0432 \u0431\u0430\u0437\u0435 \xAB{base}\xBB",
    backupFailed: "\u0411\u0443\u0431\u0430 \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430 ({label}): \u043A\u043E\u043F\u0438\u044F \u0434\u0430\u043D\u043D\u044B\u0445 \u043F\u0435\u0440\u0435\u0434 \u043F\u0440\u0430\u0432\u043A\u043E\u0439 \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B\u0430\u0441\u044C. {error}",
    restoreCommand: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438",
    restorePick: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u043E\u043F\u0438\u044E, \u0438\u0437 \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u0432\u0435\u0440\u043D\u0443\u0442\u044C",
    restoreNone: "\u041A\u043E\u043F\u0438\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442. \u0411\u0443\u0431\u0430 \u0434\u0435\u043B\u0430\u0435\u0442 \u043A\u043E\u043F\u0438\u044E \u043F\u0435\u0440\u0435\u0434 \u0442\u0435\u043C, \u043A\u0430\u043A \u0441\u0430\u043C\u0430 \u043C\u0435\u043D\u044F\u0435\u0442 \u0434\u0430\u043D\u043D\u044B\u0435 \u0431\u0430\u0437, \u0438 \u043F\u0435\u0440\u0435\u0434 \xAB\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E\xBB.",
    restoreItemNote: "\u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E: {changed}, \u0441\u043E\u0437\u0434\u0430\u043D\u043E: {created}, \u0443\u0434\u0430\u043B\u0435\u043D\u043E: {removed}",
    restoreUnfinished: "\u043F\u0440\u0435\u0440\u0432\u0430\u043D\u043E, \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u0444\u0430\u0439\u043B\u043E\u0432: {kept}",
    restoreTitle: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0444\u0430\u0439\u043B\u044B \u0442\u0430\u043A\u0438\u043C\u0438, \u043A\u0430\u043A\u0438\u043C\u0438 \u043E\u043D\u0438 \u0431\u044B\u043B\u0438 {time}?",
    restoreText: "\u0424\u0430\u0439\u043B\u043E\u0432, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u0437\u0430\u043F\u0438\u0448\u0435\u0442\u0441\u044F \u0437\u0430\u043D\u043E\u0432\u043E: {write}; \u0441\u043E\u0437\u0434\u0430\u043D\u043D\u044B\u0445 \u043F\u0440\u0430\u0432\u043A\u043E\u0439 \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443: {trash}. \u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0411\u0443\u0431\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442 \u0438\u0445 \u043D\u044B\u043D\u0435\u0448\u043D\u0438\u0439 \u0432\u0438\u0434 \u0432 \u043D\u043E\u0432\u043E\u0439 \u043A\u043E\u043F\u0438\u0438 \u2014 \u0435\u0433\u043E \u0442\u043E\u0436\u0435 \u043C\u043E\u0436\u043D\u043E \u0431\u0443\u0434\u0435\u0442 \u0432\u0435\u0440\u043D\u0443\u0442\u044C.",
    restoreLater: {
      one: "{count} \u0444\u0430\u0439\u043B \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438 \u2014 \u043E\u043D \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
      few: "{count} \u0444\u0430\u0439\u043B\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438 \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
      many: "{count} \u0444\u0430\u0439\u043B\u043E\u0432 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438 \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
      other: "{count} \u0444\u0430\u0439\u043B\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438 \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C."
    },
    restoreBlind: "\u042D\u0442\u0443 \u043A\u043E\u043F\u0438\u044E \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u0431\u043E\u043B\u0435\u0435 \u0440\u0430\u043D\u043D\u044F\u044F \u0411\u0443\u0431\u0430 \u0438\u043B\u0438 \u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u0440\u0435\u0440\u0432\u0430\u043B\u0430\u0441\u044C: \u043F\u0440\u0430\u0432\u043A\u0438 \u0432 \u044D\u0442\u0438\u0445 \u0444\u0430\u0439\u043B\u0430\u0445, \u0441\u0434\u0435\u043B\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u0441\u043B\u0435, \u0442\u043E\u0436\u0435 \u0437\u0430\u043C\u0435\u043D\u044F\u0442\u0441\u044F.",
    restoreNothingLater: {
      one: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0442\u044C \u043D\u0435\u0447\u0435\u0433\u043E: {count} \u0444\u0430\u0439\u043B, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u0451, \u043E\u043D \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C: {names}",
      few: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0442\u044C \u043D\u0435\u0447\u0435\u0433\u043E: \u0432\u0441\u0435 {count} \u0444\u0430\u0439\u043B\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u0451, \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C: {names}",
      many: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0442\u044C \u043D\u0435\u0447\u0435\u0433\u043E: \u0432\u0441\u0435 {count} \u0444\u0430\u0439\u043B\u043E\u0432, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u0451, \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C: {names}",
      other: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0442\u044C \u043D\u0435\u0447\u0435\u0433\u043E: \u0432\u0441\u0435 {count} \u0444\u0430\u0439\u043B\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u0451, \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C: {names}"
    },
    restoreDoneLater: {
      one: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0435\u0433\u043E \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      few: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0438\u0445 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      many: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0438\u0445 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      other: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0438\u0445 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}."
    },
    restoreFolders: "\u041F\u0430\u043F\u043A\u0438: {folders}.",
    restoreRefusedNote: "\u043D\u0435 \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u0442\u0441\u044F: \u0432 \u043D\u0435\u0439 \u0444\u0430\u0439\u043B\u044B \u0432\u043D\u0435 \u0434\u0430\u043D\u043D\u044B\u0445 \u0411\u0430\u0437",
    restoreRefused: "\u042D\u0442\u0443 \u043A\u043E\u043F\u0438\u044E \u0411\u0443\u0431\u0430 \u043D\u0435 \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u0442: \u0432 \u043D\u0435\u0439 \u043D\u0430\u0437\u0432\u0430\u043D\u044B \u0444\u0430\u0439\u043B\u044B \u0432\u043D\u0435 \u0434\u0430\u043D\u043D\u044B\u0445 \u0411\u0430\u0437 \u0438\u043B\u0438 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 Obsidian ({paths}). \u0418\u0445 \u0411\u0443\u0431\u0430 \u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u0435\u0442.",
    restoreMore: {
      one: "\u2026\u0438 \u0435\u0449\u0451 {count}",
      few: "\u2026\u0438 \u0435\u0449\u0451 {count}",
      many: "\u2026\u0438 \u0435\u0449\u0451 {count}",
      other: "\u2026\u0438 \u0435\u0449\u0451 {count}"
    },
    restoreButton: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C",
    restoreDone: "\u0412\u0435\u0440\u043D\u0443\u043B\u0430 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438. \u0417\u0430\u043F\u0438\u0441\u0430\u043D\u043E \u0437\u0430\u043D\u043E\u0432\u043E \u0444\u0430\u0439\u043B\u043E\u0432: {written}; \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u043E \u043E\u0431\u0440\u0430\u0442\u043D\u043E \u043D\u0430 \u043C\u0435\u0441\u0442\u043E: {moved}; \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443: {trashed}.",
    restoreMoved: {
      one: "{count} \u0444\u0430\u0439\u043B, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u043B\u0430, \u0432\u0435\u0440\u043D\u0451\u0442\u0441\u044F \u043D\u0430 \u0441\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E.",
      few: "{count} \u0444\u0430\u0439\u043B\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u043B\u0430, \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u043D\u0430 \u0441\u0432\u043E\u0438 \u043C\u0435\u0441\u0442\u0430.",
      many: "{count} \u0444\u0430\u0439\u043B\u043E\u0432, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u043B\u0430, \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u043D\u0430 \u0441\u0432\u043E\u0438 \u043C\u0435\u0441\u0442\u0430.",
      other: "{count} \u0444\u0430\u0439\u043B\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u043B\u0430, \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u043D\u0430 \u0441\u0432\u043E\u0438 \u043C\u0435\u0441\u0442\u0430."
    },
    restoreNothing: "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0442\u044C \u043D\u0435\u0447\u0435\u0433\u043E: \u0444\u0430\u0439\u043B\u044B \u0442\u0430\u043A\u0438\u0435 \u0436\u0435, \u043A\u0430\u043A \u0432 \u043A\u043E\u043F\u0438\u0438.",
    restoreFailed: "\u0412\u043E\u0437\u0432\u0440\u0430\u0442 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D: {error}",
    restorePartial: {
      one: "{count} \u0441\u0442\u0440\u043E\u043A\u0443 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: \u0432 \u043D\u0435\u0439 \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 \u0438 \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u043B, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F.",
      few: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: \u0432 \u043D\u0438\u0445 \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 \u0438 \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u043B, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F.",
      many: "{count} \u0441\u0442\u0440\u043E\u043A \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: \u0432 \u043D\u0438\u0445 \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 \u0438 \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u043B, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F.",
      other: "{count} \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: \u0432 \u043D\u0438\u0445 \u0432\u0435\u0440\u043D\u0443\u0442\u0441\u044F \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043C\u0435\u043D\u044F\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 \u0438 \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u043B, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F."
    },
    restorePartialItem: "{name} \u2014 \u0432\u0435\u0440\u043D\u0451\u0442\u0441\u044F \u0447\u0430\u0441\u0442\u0438\u0447\u043D\u043E",
    restoreArrived: {
      one: "{count} \u0444\u0430\u0439\u043B \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432 \u044D\u0442\u0438 \u043F\u0430\u043F\u043A\u0438, \u043F\u043E\u043A\u0430 \u0448\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 (\u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0438\u043B\u0438 Sync), \u2014 \u043E\u043D \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
      few: "{count} \u0444\u0430\u0439\u043B\u0430 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432 \u044D\u0442\u0438 \u043F\u0430\u043F\u043A\u0438, \u043F\u043E\u043A\u0430 \u0448\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 (\u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0438\u043B\u0438 Sync), \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
      many: "{count} \u0444\u0430\u0439\u043B\u043E\u0432 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432 \u044D\u0442\u0438 \u043F\u0430\u043F\u043A\u0438, \u043F\u043E\u043A\u0430 \u0448\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 (\u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0438\u043B\u0438 Sync), \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
      other: "{count} \u0444\u0430\u0439\u043B\u0430 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432 \u044D\u0442\u0438 \u043F\u0430\u043F\u043A\u0438, \u043F\u043E\u043A\u0430 \u0448\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430 (\u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0438\u043B\u0438 Sync), \u2014 \u043E\u043D\u0438 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C."
    },
    restoreArrivedItem: "{name} \u2014 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0440\u0430\u0432\u043A\u0438, \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F",
    restoreBaseKept: {
      one: "{count} \u0431\u0430\u0437\u0430, \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043F\u043E\u043B\u044F\u043C\u0438 \u0438 \u0432\u0438\u0434\u043E\u043C: \u0432 \u043D\u0435\u0439 \u0435\u0441\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u043B\u0438 \u0444\u0430\u0439\u043B\u044B, \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 \u043F\u043E\u0441\u043B\u0435: {names}.",
      few: "{count} \u0431\u0430\u0437\u044B, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043F\u043E\u043B\u044F\u043C\u0438 \u0438 \u0432\u0438\u0434\u0430\u043C\u0438: \u0432 \u043D\u0438\u0445 \u0435\u0441\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u043B\u0438 \u0444\u0430\u0439\u043B\u044B, \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 \u043F\u043E\u0441\u043B\u0435: {names}.",
      many: "{count} \u0431\u0430\u0437, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043F\u043E\u043B\u044F\u043C\u0438 \u0438 \u0432\u0438\u0434\u0430\u043C\u0438: \u0432 \u043D\u0438\u0445 \u0435\u0441\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u043B\u0438 \u0444\u0430\u0439\u043B\u044B, \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 \u043F\u043E\u0441\u043B\u0435: {names}.",
      other: "{count} \u0431\u0430\u0437\u044B, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u043F\u0440\u0430\u0432\u043A\u0430, \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043F\u043E\u043B\u044F\u043C\u0438 \u0438 \u0432\u0438\u0434\u0430\u043C\u0438: \u0432 \u043D\u0438\u0445 \u0435\u0441\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 \u0438\u043B\u0438 \u0444\u0430\u0439\u043B\u044B, \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435 \u043F\u043E\u0441\u043B\u0435: {names}."
    },
    restoreArrivedLeft: {
      one: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0435\u0433\u043E \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      few: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0438\u0445 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      many: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0438\u0445 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      other: "\u041E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C, \u0438\u0445 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0438 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0440\u0430\u0432\u043A\u0438: {names}."
    },
    restoreDonePartly: {
      one: "\u0412\u0435\u0440\u043D\u0443\u043B\u0430 \u0447\u0430\u0441\u0442\u0438\u0447\u043D\u043E, \u0441\u0442\u0440\u043E\u043A\u0443 \u043C\u0435\u043D\u044F\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      few: "\u0412\u0435\u0440\u043D\u0443\u043B\u0430 \u0447\u0430\u0441\u0442\u0438\u0447\u043D\u043E, \u0441\u0442\u0440\u043E\u043A\u0438 \u043C\u0435\u043D\u044F\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      many: "\u0412\u0435\u0440\u043D\u0443\u043B\u0430 \u0447\u0430\u0441\u0442\u0438\u0447\u043D\u043E, \u0441\u0442\u0440\u043E\u043A\u0438 \u043C\u0435\u043D\u044F\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}.",
      other: "\u0412\u0435\u0440\u043D\u0443\u043B\u0430 \u0447\u0430\u0441\u0442\u0438\u0447\u043D\u043E, \u0441\u0442\u0440\u043E\u043A\u0438 \u043C\u0435\u043D\u044F\u043B\u0438 \u043F\u043E\u0441\u043B\u0435 \u043F\u0440\u0430\u0432\u043A\u0438: {names}."
    },
    deletePropKept: "\u041F\u0435\u0440\u0435\u0434 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u0435\u043C \u0411\u0443\u0431\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442 \u043A\u043E\u043F\u0438\u044E \u0431\u0430\u0437\u044B; \u0432\u0435\u0440\u043D\u0443\u0442\u044C \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB.",
    propDeletedKept: "\u041A\u043E\u043F\u0438\u044F \u0434\u043E \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB.",
    newerBaseNotice: "\u0411\u0430\u0437\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0447\u0442\u0435\u043D\u0438\u044F. \u0411\u0443\u0431\u0430 \u043D\u0435 \u0441\u043C\u043E\u0433\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C, \u0447\u0442\u043E \u0435\u0451 \u043C\u043E\u0436\u043D\u043E \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C.",
    newerBaseNoCopy: "\u0411\u0443\u0431\u0430 \u043D\u0435 \u0441\u043C\u043E\u0433\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C, \u0447\u0442\u043E \u0431\u0430\u0437\u0443 \xAB{name}\xBB \u043C\u043E\u0436\u043D\u043E \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C.",
    newerBaseNoCleanup: "\u0411\u0443\u0431\u0430 \u043D\u0435 \u0441\u043C\u043E\u0433\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C, \u0447\u0442\u043E \u0431\u0430\u0437\u0443 \xAB{name}\xBB \u043C\u043E\u0436\u043D\u043E \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E \u043F\u043E\u0447\u0438\u0441\u0442\u0438\u0442\u044C.",
    newerBaseNoDelete: "\u0411\u0443\u0431\u0430 \u043D\u0435 \u0441\u043C\u043E\u0433\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C, \u0447\u0442\u043E \u0431\u0430\u0437\u0443 \xAB{name}\xBB \u043C\u043E\u0436\u043D\u043E \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E \u0443\u0434\u0430\u043B\u0438\u0442\u044C.",
    backupSchedule: "\u0421\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0445\u0441\u044F \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u0432",
    backupRowText: "\u0422\u0435\u043A\u0441\u0442 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \xAB{row}\xBB \u0438\u0437\u043C\u0435\u043D\u0451\u043D \u0430\u0433\u0435\u043D\u0442\u043E\u043C {role}",
    restoreHoldNote: "\u042D\u0442\u0443 \u043F\u0440\u0430\u0432\u043A\u0443 \u0411\u0443\u0431\u0430 \u0434\u0435\u043B\u0430\u0435\u0442 \u0441\u0430\u043C\u0430. \u041F\u043E\u043A\u0430 \u0411\u0443\u0431\u0443 \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u044F\u0442, \u043D\u0438 \u043D\u0430 \u043E\u0434\u043D\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u044D\u0442\u043E\u0433\u043E \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430 \u0411\u0443\u0431\u0430 \u043D\u0435 \u0431\u0443\u0434\u0435\u0442 \u0441\u0430\u043C\u0430 \u043C\u0435\u043D\u044F\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0431\u0430\u0437: \u043D\u0438 \u044D\u0442\u0443 \u043F\u0440\u0430\u0432\u043A\u0443, \u043D\u0438 \u0434\u0440\u0443\u0433\u0438\u0435 \u043F\u0440\u0430\u0432\u043A\u0438 \u043F\u0440\u0438 \u0437\u0430\u043F\u0443\u0441\u043A\u0435, \u043D\u0438 \u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0445\u0441\u044F \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u0432 \u0432\u043E \u0432\u0441\u0435\u0445 \u0431\u0430\u0437\u0430\u0445.",
    restoreHoldKind: "\u042D\u0442\u0443 \u043F\u0440\u0430\u0432\u043A\u0443 \u0411\u0443\u0431\u0430 \u0434\u0435\u043B\u0430\u0435\u0442 \u0441\u0430\u043C\u0430. \u041F\u043E\u043A\u0430 \u0411\u0443\u0431\u0443 \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u044F\u0442, \u043D\u0438 \u043D\u0430 \u043E\u0434\u043D\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u044D\u0442\u043E\u0433\u043E \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430 \u0411\u0443\u0431\u0430 \u043D\u0435 \u0431\u0443\u0434\u0435\u0442 \u0434\u0435\u043B\u0430\u0442\u044C \u0441\u0430\u043C\u0430: {what}. \u041E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0435\u0451 \u043F\u0440\u0430\u0432\u043A\u0438 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u0442\u0441\u044F.",
    movesHeldKinds: "\u041D\u0430 \u044D\u0442\u043E\u043C \u0438\u043B\u0438 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438 \u0432\u0435\u0440\u043D\u0443\u043B\u0438 \u043F\u0440\u0430\u0432\u043A\u0443 \u0411\u0443\u0431\u044B. \u041F\u043E\u043A\u0430 \u0411\u0443\u0431\u0443 \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u044F\u0442, \u043E\u043D\u0430 \u043D\u0435 \u0434\u0435\u043B\u0430\u0435\u0442 \u0441\u0430\u043C\u0430: {what}.",
    holdWhatAll: "\u043D\u0438\u043A\u0430\u043A\u0438\u0445 \u043F\u0440\u0430\u0432\u043E\u043A \u0434\u0430\u043D\u043D\u044B\u0445 \u0431\u0430\u0437, \u0438 \u0441\u0442\u0440\u043E\u043A \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0445\u0441\u044F \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u0432 \u0442\u043E\u0436\u0435",
    holdWhatTags: "\u043F\u0435\u0440\u0435\u043D\u043E\u0441 \xAB\u0422\u0435\u0433\u043E\u0432\xBB \u0432 \xAB\u041C\u0435\u0442\u043A\u0438\xBB \u0432\u043E \u0432\u0441\u0435\u0445 \u0431\u0430\u0437\u0430\u0445",
    holdWhatRepeat: "\u043F\u0435\u0440\u0435\u043D\u043E\u0441 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\u0430\xBB \u0432 \u0448\u0430\u0431\u043B\u043E\u043D\u044B \u0432\u043E \u0432\u0441\u0435\u0445 \u0431\u0430\u0437\u0430\u0445",
    holdWhatPeople: "\u043F\u0435\u0440\u0435\u043D\u043E\u0441 \u043B\u044E\u0434\u0435\u0439 \u0438\u0437 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432 \u043F\u043E\u043B\u0435\u0439 \u0441 \u043B\u044E\u0434\u044C\u043C\u0438",
    holdWhatCreated: "\u043F\u043E\u0447\u0438\u043D\u043A\u0443 \u0434\u0430\u0442\u044B \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u044F \u0431\u0430\u0437",
    holdWhatCopies: "\u043F\u043E\u0447\u0438\u043D\u043A\u0443 \u043F\u0430\u043F\u043E\u043A \u0431\u0430\u0437, \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u0432\u0440\u0443\u0447\u043D\u0443\u044E",
    holdWhatPrototype: "\u043F\u0435\u0440\u0435\u043D\u043E\u0441 \u0431\u0430\u0437 \u0438\u0437 \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u0430 \xABBuba Bases\xBB",
    holdWhatSchedule: "\u0441\u0442\u0440\u043E\u043A\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E\u0449\u0438\u0445\u0441\u044F \u0448\u0430\u0431\u043B\u043E\u043D\u043E\u0432 \u0432\u043E \u0432\u0441\u0435\u0445 \u0431\u0430\u0437\u0430\u0445",
    movesHeld: "\u0411\u0443\u0431\u0430 \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442 \u0434\u0430\u043D\u043D\u044B\u0435 \u0431\u0430\u0437 \u0441\u0430\u043C\u0430: \u043D\u0430 \u044D\u0442\u043E\u043C \u0438\u043B\u0438 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438 \u0432\u0435\u0440\u043D\u0443\u043B\u0438 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0442\u0430\u043A\u043E\u0439 \u043F\u0440\u0430\u0432\u043A\u0438. \u041F\u0440\u0430\u0432\u043A\u0438 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u0442\u0441\u044F \u0441\u043E \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0439 \u0432\u0435\u0440\u0441\u0438\u0435\u0439 \u0411\u0443\u0431\u044B.",
    backupPrototype: "\u0411\u0430\u0437\u044B, \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0451\u043D\u043D\u044B\u0435 \u0438\u0437 \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u0430 \xABBuba Bases\xBB"
  }
};
var t = translator(strings);

// vendor/buba-obsidian/src/core/bases/links.ts
var LINK = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/;
function parseLink(value) {
  if (typeof value !== "string") return null;
  const m = LINK.exec(value);
  if (!m) return null;
  const path = m[1].trim();
  const label = (m[2] ?? path.split("/").pop() ?? path).trim();
  return { path, label };
}

// vendor/buba-obsidian/src/core/bases/colors.ts
var OPTION_COLORS = [
  "default",
  "gray",
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red"
];
var TONES = {
  default: null,
  gray: null,
  brown: "#00deff",
  orange: "#ff9c00",
  yellow: "#bfd300",
  green: "#00ff8f",
  blue: "#4ea7fc",
  purple: "#b18cff",
  pink: "#ff00f8",
  red: "#ff007e"
};
var LEGACY = { cyan: "blue", magenta: "purple" };
var OPTION_HEX = Object.fromEntries(
  [...OPTION_COLORS, ...Object.keys(LEGACY)].flatMap((name) => {
    const hex = TONES[canonical(name)];
    return hex ? [[name, hex]] : [];
  })
);
var HEX = /^#[0-9a-f]{6}$/i;
function optionColorName(color) {
  return canonical(color);
}
function canonical(color) {
  if (typeof color !== "string") return null;
  if (Object.hasOwn(TONES, color)) return color;
  return Object.hasOwn(LEGACY, color) ? LEGACY[color] : null;
}
function optionColorCss(color) {
  if (typeof color !== "string") return null;
  if (HEX.test(color)) return color.toLowerCase();
  const name = canonical(color);
  return name ? TONES[name] : null;
}

// vendor/buba-obsidian/src/core/bases/status-group.ts
var STATUS_GROUPS = ["todo", "progress", "done"];

// vendor/buba-obsidian/src/core/bases/currency.ts
var CURRENCIES = {
  rub: { code: "RUB", sign: "\u20BD", before: false },
  usd: { code: "USD", sign: "$", before: true },
  eur: { code: "EUR", sign: "\u20AC", before: true },
  gbp: { code: "GBP", sign: "\xA3", before: true },
  cny: { code: "CNY", sign: "CN\xA5", before: true },
  jpy: { code: "JPY", sign: "\xA5", before: true },
  krw: { code: "KRW", sign: "\u20A9", before: true },
  inr: { code: "INR", sign: "\u20B9", before: true },
  thb: { code: "THB", sign: "\u0E3F", before: true },
  idr: { code: "IDR", sign: "Rp", before: true },
  vnd: { code: "VND", sign: "\u20AB", before: false },
  sgd: { code: "SGD", sign: "S$", before: true },
  hkd: { code: "HKD", sign: "HK$", before: true },
  aed: { code: "AED", sign: "AED", before: true },
  try: { code: "TRY", sign: "\u20BA", before: true },
  ils: { code: "ILS", sign: "\u20AA", before: true },
  uah: { code: "UAH", sign: "\u20B4", before: false },
  kzt: { code: "KZT", sign: "\u20B8", before: false },
  byn: { code: "BYN", sign: "Br", before: false },
  gel: { code: "GEL", sign: "\u20BE", before: false },
  amd: { code: "AMD", sign: "\u058F", before: false },
  pln: { code: "PLN", sign: "z\u0142", before: false },
  czk: { code: "CZK", sign: "K\u010D", before: false },
  chf: { code: "CHF", sign: "CHF", before: true },
  sek: { code: "SEK", sign: "kr", before: false },
  nok: { code: "NOK", sign: "kr", before: false },
  dkk: { code: "DKK", sign: "kr", before: false },
  cad: { code: "CAD", sign: "CA$", before: true },
  aud: { code: "AUD", sign: "A$", before: true },
  brl: { code: "BRL", sign: "R$", before: true },
  mxn: { code: "MXN", sign: "MX$", before: true }
};
var CURRENCY_IDS = Object.keys(CURRENCIES);
var SIGNS = [...new Set(Object.values(CURRENCIES).map((c) => c.sign))].sort(
  (a, b) => b.length - a.length
);

// vendor/buba-obsidian/src/core/bases/values.ts
function asList(value) {
  if (value === void 0 || value === null || value === "") return [];
  return Array.isArray(value) ? value : [value];
}
function isEmpty(value) {
  return value === void 0 || value === null || value === "" || Array.isArray(value) && value.length === 0;
}
function textValues(value) {
  return asList(value).filter((v) => typeof v === "string" || typeof v === "number" || typeof v === "boolean").map(String);
}

// vendor/buba-obsidian/src/core/bases/status.ts
function groupOf(option) {
  return option?.group ?? "todo";
}
var fold = (s) => s.trim().toLocaleLowerCase();
function statusOption(options, raw) {
  const v = asList(raw)[0];
  if (typeof v !== "string" || !v.trim()) return void 0;
  const want = fold(v);
  return options?.find((o) => fold(o.name) === want);
}
function valueGroup(options, raw) {
  const o = statusOption(options, raw);
  return o ? groupOf(o) : null;
}
function byGroup(options) {
  const list = options ?? [];
  return STATUS_GROUPS.flatMap((g) => list.filter((o) => groupOf(o) === g));
}
var PRIORITIES = ["urgent", "high", "medium", "low"];
function parsePriority(raw) {
  const v = asList(raw)[0];
  if (typeof v !== "string" && typeof v !== "number") return null;
  const s = fold(String(v));
  if (!s) return null;
  if (PRIORITIES.includes(s)) return s;
  const p = /^p([0-5])$/.exec(s);
  if (p) return ["urgent", "high", "high", "medium", "low", "low"][Number(p[1])];
  const letter = { u: "urgent", h: "high", m: "medium", l: "low" };
  if (letter[s]) return letter[s];
  for (const dict of Object.values(strings)) {
    const d = dict;
    for (const key of PRIORITIES) {
      const label = d[`priority${key[0].toUpperCase()}${key.slice(1)}`];
      if (typeof label === "string" && fold(label) === s) return key;
    }
  }
  return null;
}

// vendor/buba-obsidian/src/core/i18n/dict/inspector.ts
var en2 = {
  // Panel, commands, menu
  panelTitle: "File panel",
  commandOpenPanel: "Show file panel",
  menuOpenPanel: "File panel",
  commandCopyPath: "Copy path of selected file",
  selectFile: "Select a file",
  storageClosed: "Storage isn't open",
  // "File" section
  fileCount: { one: "{count} file", other: "{count} files" },
  labelPath: "Path",
  labelSize: "Size",
  labelType: "Type",
  labelCreated: "Created",
  labelModified: "Modified",
  typeImage: "{ext} image",
  typeVideo: "{ext} video",
  typeAudio: "{ext} audio",
  typeFile: "{ext} file",
  typeNoExt: "File",
  nameInvalidChars: "File name cannot contain any of these characters: {signs}",
  nameEmpty: "File name cannot be empty.",
  nameDot: "File name must not start with a dot.",
  nameUnsafeChars: "Links will not work with file names containing any of these characters: {signs}",
  nameTaken: "There's already a file with the same name",
  renameFailed: "Couldn't rename: {error}",
  copyPath: "Copy path",
  pathCopied: "Path copied",
  pathCopyFailed: "Couldn't copy the path",
  // Size: the number is already formatted for the Obsidian language (`size`), the word form follows `count`
  sizeBytes: { one: "{size} byte", other: "{size} bytes" },
  sizeKB: "{size} KB",
  sizeMB: "{size} MB",
  sizeGB: "{size} GB",
  sizeTB: "{size} TB",
  sizePB: "{size} PB",
  // Preview and dimensions
  moreFiles: "and {count} more",
  labelResolution: "Dimensions",
  labelDuration: "Duration",
  // Tags and rating
  tagsTitle: "Tags",
  tagShare: "{count} of {total}",
  removeTag: "Remove tag \u201C{tag}\u201D",
  addTag: "Add tag",
  removeTagFailed: "Couldn't remove tag \u201C{tag}\u201D",
  ratingTitle: "Rating",
  replaceRatings: "These files have different ratings. Give all {count} files a rating of {rating} out of 5?",
  setRatings: "Set rating",
  ratingStars: "{stars} of 5",
  ratingFailed: "Couldn't set the rating",
  // Comments
  commentsTitle: "Comments",
  commentsOneFile: "Select one file to see its comments",
  commentPlaceholder: "Comment",
  addComment: "Add comment",
  deleteComment: "Delete comment",
  commentByAgent: "Agent",
  commentLinearAuthor: "{author} \xB7 Linear",
  commentLinearUnknownAuthor: "Unknown author",
  commentOnBehalfOf: "{author} on behalf of {person}",
  commentShowFullQuote: "Show full quote",
  commentLatestRevisionOnly: "Only the latest revision is available",
  markDone: "Mark as done",
  markNotDone: "Mark as not done",
  doneGroup: "Done ({count})",
  commentLeft: "{count} left",
  commentPasteCut: "Comments are limited to {max} characters: the pasted text was cut",
  commentAddFailed: "Couldn't add the comment",
  commentMarkFailed: "Couldn't mark the comment",
  commentDeleteFailed: "Couldn't delete the comment",
  commentDeleted: "Comment deleted",
  commentUndo: "Undo",
  commentRestoreFailed: "Couldn't bring the comment back",
  // Threads as in Notion (bases review 30.10, C5, C6)
  commentYou: "Me",
  commentEdited: "(edited)",
  commentAddPlaceholder: "Comment\u2026",
  commentThreadCount: { one: "{count} discussion", other: "{count} discussions" },
  commentReplyPlaceholder: "Reply\u2026",
  commentAttach: "Attach a file",
  commentAttaching: "Attaching files\u2026",
  commentAttachmentLimit: "A comment can have up to {count} attachments.",
  commentAttachmentName: "Show full file name: {name}",
  commentDetach: "Remove {name} from this message",
  commentSend: "Send",
  commentResolve: "Resolve",
  commentReopen: "Reopen",
  commentMore: "More",
  commentEdit: "Edit comment",
  commentCopyLink: "Copy link",
  commentLinkCopied: "Link copied",
  commentDelete: "Delete",
  commentCancel: "Cancel",
  commentSave: "Save",
  commentShowReplies: "Show {count} more",
  commentEditFailed: "Couldn't save the comment",
  commentEditedAt: "Edited {date}",
  commentEditMoved: "The comment was edited elsewhere: your text stays in the field",
  commentEditGone: "The comment was deleted elsewhere: your text moved to the new comment field",
  commentAttachFailed: "Couldn't attach the file",
  discussionsTitle: "All discussions",
  discussionsOpen: "Open",
  discussionsResolved: "Resolved",
  discussionsClose: "Close",
  discussionsNone: "No open discussions",
  discussionsNoneResolved: "No resolved discussions",
  discussionsButton: "Discussions",
  commentOnText: "Comment",
  // Short comment time
  agoNow: "now",
  agoMinutes: "{count}m",
  agoHours: "{count}h",
  agoDays: "{count}d",
  // Link
  linkTitle: "Link",
  linkOneFile: "Select one file to see its link",
  linkField: "Link",
  openLink: "Open link",
  copyLink: "Copy link",
  linkHidden: "The link has hidden characters \u2014 paste it again",
  linkCredentials: "The link can't have a username and password before @",
  linkScheme: "A link must start with {http} or {https}",
  linkSaveFailed: "Couldn't save the link",
  linkCopied: "Link copied",
  linkCopyFailed: "Couldn't copy the link",
  // On canvases
  boardsTitle: "On canvases",
  boardsNone: "Not on any canvas"
};
var strings2 = {
  en: en2,
  ru: {
    panelTitle: "\u041F\u0430\u043D\u0435\u043B\u044C \u0444\u0430\u0439\u043B\u0430",
    commandOpenPanel: "\u041F\u0430\u043D\u0435\u043B\u044C \u0444\u0430\u0439\u043B\u0430",
    menuOpenPanel: "\u041F\u0430\u043D\u0435\u043B\u044C \u0444\u0430\u0439\u043B\u0430",
    commandCopyPath: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u0443\u0442\u044C \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u043D\u043E\u0433\u043E \u0444\u0430\u0439\u043B\u0430",
    selectFile: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u0430\u0439\u043B",
    storageClosed: "\u0425\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043D\u0435 \u043E\u0442\u043A\u0440\u044B\u0442\u043E",
    fileCount: {
      one: "{count} \u0444\u0430\u0439\u043B",
      few: "{count} \u0444\u0430\u0439\u043B\u0430",
      many: "{count} \u0444\u0430\u0439\u043B\u043E\u0432",
      other: "{count} \u0444\u0430\u0439\u043B\u043E\u0432"
    },
    labelPath: "\u041F\u0443\u0442\u044C",
    labelSize: "\u0412\u0435\u0441",
    labelType: "\u0422\u0438\u043F",
    labelCreated: "\u0421\u043E\u0437\u0434\u0430\u043D",
    labelModified: "\u0418\u0437\u043C\u0435\u043D\u0451\u043D",
    typeImage: "\u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 {ext}",
    typeVideo: "\u0412\u0438\u0434\u0435\u043E {ext}",
    typeAudio: "\u0410\u0443\u0434\u0438\u043E {ext}",
    typeFile: "\u0424\u0430\u0439\u043B {ext}",
    typeNoExt: "\u0424\u0430\u0439\u043B",
    nameInvalidChars: "\u0418\u043C\u044F \u0444\u0430\u0439\u043B\u0430 \u043D\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0435 \u0441\u0438\u043C\u0432\u043E\u043B\u044B: {signs}",
    nameEmpty: "\u0418\u043C\u044F \u0444\u0430\u0439\u043B\u0430 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u043E\u0441\u0442\u0430\u0432\u0430\u0442\u044C\u0441\u044F \u043F\u0443\u0441\u0442\u044B\u043C.",
    nameDot: "\u0418\u043C\u044F \u0444\u0430\u0439\u043B\u0430 \u043D\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u043D\u0430\u0447\u0438\u043D\u0430\u0442\u044C\u0441\u044F \u0441 \u0442\u043E\u0447\u043A\u0438.",
    nameUnsafeChars: "\u0421\u0441\u044B\u043B\u043A\u0438 \u043D\u0435 \u0431\u0443\u0434\u0443\u0442 \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0432 \u043D\u0430\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u043D\u0438\u0438 \u0444\u0430\u0439\u043B\u043E\u0432 \u043B\u044E\u0431\u043E\u0433\u043E \u0438\u0437 \u044D\u0442\u0438\u0445 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432: {signs}",
    nameTaken: "\u0424\u0430\u0439\u043B \u0441 \u0442\u0430\u043A\u0438\u043C \u0438\u043C\u0435\u043D\u0435\u043C \u0443\u0436\u0435 \u0435\u0441\u0442\u044C",
    renameFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u0438\u043C\u0435\u043D\u043E\u0432\u0430\u0442\u044C: {error}",
    copyPath: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u0443\u0442\u044C",
    pathCopied: "\u041F\u0443\u0442\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D",
    pathCopyFailed: "\u041F\u0443\u0442\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    sizeBytes: { one: "{size} \u0431\u0430\u0439\u0442", few: "{size} \u0431\u0430\u0439\u0442", many: "{size} \u0431\u0430\u0439\u0442", other: "{size} \u0431\u0430\u0439\u0442" },
    sizeKB: "{size} \u041A\u0411",
    sizeMB: "{size} \u041C\u0411",
    sizeGB: "{size} \u0413\u0411",
    sizeTB: "{size} \u0422\u0411",
    sizePB: "{size} \u041F\u0411",
    moreFiles: "\u0438 \u0435\u0449\u0451 {count}",
    labelResolution: "\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435",
    labelDuration: "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C",
    tagsTitle: "\u041C\u0435\u0442\u043A\u0438",
    tagShare: "{count} \u0438\u0437 {total}",
    removeTag: "\u0421\u043D\u044F\u0442\u044C \u043C\u0435\u0442\u043A\u0443 \xAB{tag}\xBB",
    addTag: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043C\u0435\u0442\u043A\u0443",
    removeTagFailed: "\u041C\u0435\u0442\u043A\u0443 \xAB{tag}\xBB \u0441\u043D\u044F\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    ratingTitle: "\u0420\u0435\u0439\u0442\u0438\u043D\u0433",
    replaceRatings: "\u0423 \u0444\u0430\u0439\u043B\u043E\u0432 \u0440\u0430\u0437\u043D\u044B\u0435 \u043E\u0446\u0435\u043D\u043A\u0438. \u041F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0432\u0441\u0435\u043C \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u043C ({count}) \u043E\u0446\u0435\u043D\u043A\u0443 {rating} \u0438\u0437 5?",
    setRatings: "\u041F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043E\u0446\u0435\u043D\u043A\u0443",
    ratingStars: "{stars} \u0438\u0437 5",
    ratingFailed: "\u0420\u0435\u0439\u0442\u0438\u043D\u0433 \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    commentsTitle: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438",
    commentsOneFile: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438 \u2014 \u0443 \u043E\u0434\u043D\u043E\u0433\u043E \u0444\u0430\u0439\u043B\u0430",
    commentPlaceholder: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439",
    addComment: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439",
    deleteComment: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439",
    markDone: "\u041E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u044B\u043C",
    markNotDone: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0432 \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0435",
    doneGroup: "\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u044B\u0435 ({count})",
    commentLeft: "\u043E\u0441\u0442\u0430\u043B\u043E\u0441\u044C {count}",
    commentPasteCut: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u2014 \u043D\u0435 \u0434\u043B\u0438\u043D\u043D\u0435\u0435 {max} \u0437\u043D\u0430\u043A\u043E\u0432: \u0432\u0441\u0442\u0430\u0432\u043A\u0430 \u043E\u0431\u0440\u0435\u0437\u0430\u043D\u0430",
    commentAddFailed: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    commentMarkFailed: "\u041E\u0442\u043C\u0435\u0442\u043A\u0443 \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    commentDeleteFailed: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    commentDeleted: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0443\u0434\u0430\u043B\u0451\u043D",
    commentUndo: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C",
    commentRestoreFailed: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0432\u0435\u0440\u043D\u0443\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    commentYou: "\u042F",
    commentEdited: "(\u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E)",
    commentAddPlaceholder: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439\u2026",
    commentThreadCount: {
      one: "{count} \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0435",
      few: "{count} \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u044F",
      many: "{count} \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0439",
      other: "{count} \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u044F"
    },
    commentReplyPlaceholder: "\u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C\u2026",
    commentAttach: "\u041F\u0440\u0438\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0444\u0430\u0439\u043B",
    commentAttaching: "\u041F\u0440\u0438\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u0438\u0435 \u0444\u0430\u0439\u043B\u043E\u0432\u2026",
    commentAttachmentLimit: "\u0412 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0434\u043E {count} \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0439.",
    commentAttachmentName: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u043E\u043B\u043D\u043E\u0435 \u0438\u043C\u044F \u0444\u0430\u0439\u043B\u0430 \xAB{name}\xBB",
    commentDetach: "\u0423\u0431\u0440\u0430\u0442\u044C \xAB{name}\xBB \u0438\u0437 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F",
    commentSend: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C",
    commentResolve: "\u0420\u0435\u0448\u0435\u043D\u043E",
    commentReopen: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u043D\u043E\u0432\u0430",
    commentMore: "\u0415\u0449\u0451",
    commentEdit: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439",
    commentCopyLink: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443",
    commentLinkCopied: "\u0421\u0441\u044B\u043B\u043A\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430",
    commentDelete: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    commentCancel: "\u041E\u0442\u043C\u0435\u043D\u0430",
    commentSave: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",
    commentShowReplies: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0435\u0449\u0451 {count}",
    commentEditFailed: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    commentEditedAt: "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u043E {date}",
    commentEditMoved: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438 \u043D\u0430 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u2014 \u0432\u0430\u0448 \u0442\u0435\u043A\u0441\u0442 \u043E\u0441\u0442\u0430\u043B\u0441\u044F \u0432 \u043F\u043E\u043B\u0435",
    commentEditGone: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0443\u0434\u0430\u043B\u0438\u043B\u0438 \u043D\u0430 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435 \u2014 \u0432\u0430\u0448 \u0442\u0435\u043A\u0441\u0442 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0451\u043D \u0432 \u043F\u043E\u043B\u0435 \u043D\u043E\u0432\u043E\u0433\u043E \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F",
    commentAttachFailed: "\u0424\u0430\u0439\u043B \u043F\u0440\u0438\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    discussionsTitle: "\u0412\u0441\u0435 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u044F",
    discussionsOpen: "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435",
    discussionsResolved: "\u0420\u0435\u0448\u0451\u043D\u043D\u044B\u0435",
    discussionsClose: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
    discussionsNone: "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0439 \u043D\u0435\u0442",
    discussionsNoneResolved: "\u0420\u0435\u0448\u0451\u043D\u043D\u044B\u0445 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0439 \u043D\u0435\u0442",
    discussionsButton: "\u041E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u044F",
    commentOnText: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    commentByAgent: "\u0410\u0433\u0435\u043D\u0442",
    commentLinearAuthor: "{author} \xB7 Linear",
    commentLinearUnknownAuthor: "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0430\u0432\u0442\u043E\u0440",
    commentOnBehalfOf: "{author} \u043E\u0442 \u0438\u043C\u0435\u043D\u0438 {person}",
    commentShowFullQuote: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0446\u0438\u0442\u0430\u0442\u0443 \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E",
    commentLatestRevisionOnly: "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u0440\u0435\u0434\u0430\u043A\u0446\u0438\u044F",
    agoNow: "\u0441\u0435\u0439\u0447\u0430\u0441",
    agoMinutes: "{count} \u043C\u0438\u043D",
    agoHours: "{count} \u0447",
    agoDays: "{count} \u0434",
    linkTitle: "\u0421\u0441\u044B\u043B\u043A\u0430",
    linkOneFile: "\u0421\u0441\u044B\u043B\u043A\u0430 \u2014 \u0443 \u043E\u0434\u043D\u043E\u0433\u043E \u0444\u0430\u0439\u043B\u0430",
    linkField: "\u0421\u0441\u044B\u043B\u043A\u0430",
    openLink: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443",
    copyLink: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443",
    linkHidden: "\u0412 \u0441\u0441\u044B\u043B\u043A\u0435 \u0435\u0441\u0442\u044C \u043D\u0435\u0432\u0438\u0434\u0438\u043C\u044B\u0435 \u0437\u043D\u0430\u043A\u0438 \u2014 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0435\u0451 \u0437\u0430\u043D\u043E\u0432\u043E",
    linkCredentials: "\u0412 \u0441\u0441\u044B\u043B\u043A\u0435 \u043D\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u0438\u043C\u0435\u043D\u0438 \u0438 \u043F\u0430\u0440\u043E\u043B\u044F \u043F\u0435\u0440\u0435\u0434 @",
    linkScheme: "\u0421\u0441\u044B\u043B\u043A\u0430 \u2014 \u0442\u043E\u043B\u044C\u043A\u043E \u0441 {http} \u0438\u043B\u0438 {https}",
    linkSaveFailed: "\u0421\u0441\u044B\u043B\u043A\u0443 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    linkCopied: "\u0421\u0441\u044B\u043B\u043A\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430",
    linkCopyFailed: "\u0421\u0441\u044B\u043B\u043A\u0443 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C",
    boardsTitle: "\u041D\u0430 \u0445\u043E\u043B\u0441\u0442\u0430\u0445",
    boardsNone: "\u041D\u0438 \u043D\u0430 \u043E\u0434\u043D\u043E\u043C \u0445\u043E\u043B\u0441\u0442\u0435"
  }
};
var t2 = translator(strings2);

// vendor/buba-obsidian/src/core/inspector/date.ts
var DEFAULT_DATE_LOOK = Object.freeze({ dateFormat: "dmy", timeFormat: "24h" });
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
var WEEK = 7 * DAY;

// vendor/buba-obsidian/src/core/bases/dates.ts
var DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/;
var ZONED = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})/;
var DAY_MS = 864e5;
function parseCivil(value) {
  if (typeof value !== "string") return null;
  const zoned = ZONED.exec(value.trim());
  if (zoned) {
    const at = new Date(zoned[0].replace(" ", "T").replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
    if (!Number.isNaN(at.getTime()))
      return {
        year: at.getFullYear(),
        month: at.getMonth() + 1,
        day: at.getDate(),
        hour: at.getHours(),
        minute: at.getMinutes()
      };
  }
  const m = DATE.exec(value.trim());
  if (!m) return null;
  const d = { year: +m[1], month: +m[2], day: +m[3] };
  if (d.month < 1 || d.month > 12 || d.day < 1 || d.day > 31) return null;
  if (m[4] !== void 0) {
    d.hour = +m[4];
    d.minute = +m[5];
  }
  return d;
}
function dayNumber(d) {
  return Math.round(Date.UTC(d.year, d.month - 1, d.day) / DAY_MS);
}
function weekStart(language) {
  const tag = language.toLowerCase();
  return tag === "en" || tag === "en-us" ? 0 : 1;
}

// vendor/buba-obsidian/src/core/bases/days.ts
var DAY_MS2 = 864e5;
function fromDayNumber(n) {
  const d = new Date(n * DAY_MS2);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}
function addDays(d, n) {
  return withTime(fromDayNumber(dayNumber(d) + n), d);
}
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function addMonths(d, n, anchor = d.day) {
  const total = d.year * 12 + (d.month - 1) + n;
  const year = Math.floor(total / 12);
  const month = total % 12 + 1;
  return withTime({ year, month, day: Math.min(anchor, daysInMonth(year, month)) }, d);
}
function weekdayOf(d) {
  return new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
}
var pad = (n) => String(n).padStart(2, "0");
function civilText(d) {
  const day = `${String(d.year).padStart(4, "0")}-${pad(d.month)}-${pad(d.day)}`;
  return d.hour === void 0 ? day : `${day}T${pad(d.hour)}:${pad(d.minute ?? 0)}`;
}
function withTime(d, from) {
  if (from.hour === void 0) return d;
  return { ...d, hour: from.hour, minute: from.minute ?? 0 };
}

// vendor/buba-obsidian/src/core/bases/calendar.ts
var REL_DIRS = ["past", "next", "this"];
var REL_UNITS = ["day", "week", "month", "year"];
function parseRelPeriod(value) {
  if (typeof value !== "string") return null;
  const [dir, unit] = value.split(":");
  if (!REL_DIRS.includes(dir) || !REL_UNITS.includes(unit))
    return null;
  return { dir, unit };
}
function weekFirstDay(d, start) {
  return dayNumber(d) - (weekdayOf(d) - start + 7) % 7;
}
function relRange(p, today, start) {
  const t5 = dayNumber(today);
  const back = (n) => p.unit === "day" ? t5 - n : p.unit === "week" ? t5 - 7 * n : dayNumber(addMonths(today, -(p.unit === "month" ? 1 : 12) * n));
  const ahead = (n) => p.unit === "day" ? t5 + n : p.unit === "week" ? t5 + 7 * n : dayNumber(addMonths(today, (p.unit === "month" ? 1 : 12) * n));
  if (p.dir === "past") return [back(1), t5];
  if (p.dir === "next") return [t5, ahead(1)];
  switch (p.unit) {
    case "day":
      return [t5, t5];
    case "week": {
      const first = weekFirstDay(today, start);
      return [first, first + 6];
    }
    case "month":
      return [
        dayNumber({ year: today.year, month: today.month, day: 1 }),
        dayNumber({ year: today.year, month: today.month, day: daysInMonth(today.year, today.month) })
      ];
    case "year":
      return [
        dayNumber({ year: today.year, month: 1, day: 1 }),
        dayNumber({ year: today.year, month: 12, day: 31 })
      ];
  }
}

// vendor/buba-obsidian/src/core/bases/tags.ts
var TAGS_KEY = "tags";
var TAGS_PROP = `note.${TAGS_KEY}`;
function cleanTag(text) {
  const tag = text.trim().replace(/^#+/, "").replace(/\s+/g, "-").replace(/[!"#$%&'()*+,.:;<=>?@^`{|}~[\]\\]/g, "").replace(/^\/+|\/+$/g, "");
  if (!tag || /^[0-9/]+$/.test(tag)) return null;
  return tag;
}
function tagList(raw) {
  const parts = [];
  if (Array.isArray(raw)) {
    for (const x of raw) if (typeof x === "string" || typeof x === "number") parts.push(String(x));
  } else if (typeof raw === "string") parts.push(...raw.split(/[,\s]+/));
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const p of parts) {
    const tag = cleanTag(p);
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      out.push(tag);
    }
  }
  return out;
}

// vendor/buba-obsidian/src/core/bases/groups.ts
var NO_VALUE = "";
function dayOf(value) {
  const text = typeof value === "string" ? value : value instanceof Date ? value.toISOString() : String(value);
  return /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0] ?? text;
}
function valueKeys(raw, type, linkKey) {
  if (type === "checkbox") return [{ key: raw === true ? "true" : "false", value: raw === true }];
  if (type === "relation") {
    const out = [];
    for (const v of asList(raw)) {
      const path = parseLink(v)?.path ?? (typeof v === "string" ? v : "");
      const key = path ? linkKey?.(path) ?? path : "";
      if (key && !out.some((o) => o.key === key)) out.push({ key, value: v });
    }
    return out.length ? out : [{ key: NO_VALUE, value: null }];
  }
  if (type === "multi" || type === "tags") {
    const out = [];
    for (const v of type === "tags" ? tagList(raw) : textValues(raw))
      if (v && !out.some((o) => o.key === v)) out.push({ key: v, value: v });
    return out.length ? out : [{ key: NO_VALUE, value: null }];
  }
  const list = asList(raw);
  if (!list.length) return [{ key: NO_VALUE, value: null }];
  if (type === "priority") {
    const p = parsePriority(raw);
    return p ? [{ key: p, value: p }] : [{ key: NO_VALUE, value: null }];
  }
  if (type === "date" || type === "created" || type === "edited")
    return [{ key: dayOf(list[0]), value: list[0] }];
  if (type === "number" && typeof list[0] === "number") return [{ key: String(list[0]), value: list[0] }];
  const text = textValues(raw).join(", ");
  return text ? [{ key: text, value: list.length > 1 ? text : list[0] }] : [{ key: NO_VALUE, value: null }];
}
function groupRows(rows, keysOf) {
  const out = /* @__PURE__ */ new Map();
  for (const row of rows) {
    for (const { key, value } of keysOf(row)) {
      let g = out.get(key);
      if (!g) out.set(key, g = { key, items: [], sample: value });
      g.items.push(row);
    }
  }
  return out;
}
var collator = new Intl.Collator(void 0, { numeric: true, sensitivity: "base" });
function defaultGroupOrder(type, options, seen, descending = false) {
  const keys = new Set(seen);
  let rest;
  if (type === "checkbox") rest = ["false", "true"];
  else if (type === "select" || type === "multi" || type === "status") {
    const names = (type === "status" ? byGroup(options) : options ?? []).map((o) => o.name);
    rest = [...names, ...[...keys].filter((k) => k !== NO_VALUE && !names.includes(k))];
  } else if (type === "priority") rest = [...PRIORITIES];
  else if (type === "number")
    rest = [...keys].filter((k) => k !== NO_VALUE).sort((a, b) => Number(a) - Number(b));
  else rest = [...keys].filter((k) => k !== NO_VALUE).sort(collator.compare);
  if (descending) rest.reverse();
  return keys.has(NO_VALUE) ? [...rest, NO_VALUE] : rest;
}
var strings3 = (value) => Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
function parseGroupPrefs(raw) {
  const data = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const pinned = strings3(data.pinned);
  const order = strings3(data.order);
  const dates = data.dates;
  return {
    // A pinned group (before B6) stays where it stood: first, in the own order.
    order: pinned.length ? [...pinned, ...order.filter((k) => !pinned.includes(k))] : order,
    hidden: strings3(data.hidden),
    pinned: [],
    collapsed: strings3(data.collapsed),
    hideEmpty: data.hideEmpty === true,
    ...dates === "relative" || dates === "week" || dates === "month" || dates === "year" ? { dates } : {},
    ...data.by === "group" || data.by === "letter" ? { by: data.by } : {},
    ...data.desc === true ? { desc: true } : {}
  };
}
function arrangeGroups(defaults, count, prefs) {
  const all = [...new Set(defaults)];
  const order = new Map(prefs.order.map((k, i) => [k, i]));
  const hidden = new Set(prefs.hidden);
  const rank = (k, i) => order.get(k) ?? prefs.order.length + i;
  const ordered = all.map((k, i) => ({ k, i, r: rank(k, i) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.k);
  const shown = ordered.filter((k) => !hidden.has(k) && !(prefs.hideEmpty && count(k) === 0));
  return { ordered, shown };
}
function datePeriodKey(raw, unit, start) {
  const d = parseCivil(asList(raw)[0]);
  if (!d) return NO_VALUE;
  if (unit === "week") return civilText(fromDayNumber(weekFirstDay(d, start)));
  const month = `${d.year}-${String(d.month).padStart(2, "0")}`;
  return unit === "month" ? month : String(d.year);
}
function datePeriodStart(key) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return key;
  if (/^\d{4}-\d{2}$/.test(key)) return `${key}-01`;
  if (/^\d{4}$/.test(key)) return `${key}-01-01`;
  return null;
}
function datePeriodLabel(key, unit, year, lang) {
  const start = datePeriodStart(key);
  const d = start ? parseCivil(start) : null;
  if (!d || !unit) return key;
  const at = new Date(Date.UTC(d.year, d.month - 1, d.day));
  if (unit === "year") return String(d.year);
  if (unit === "month") {
    const month = new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(at);
    return t("monthTitle", {
      month: month.charAt(0).toLocaleUpperCase(lang) + month.slice(1),
      year: String(d.year)
    });
  }
  const sameYear = d.year === year;
  const day = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
    ...sameYear ? {} : { year: "numeric" },
    timeZone: "UTC"
  }).format(at);
  return t("groupWeekOf", { date: day });
}
function dateBucketLabel(key) {
  switch (key) {
    case "overdue":
      return t("dateOverdue");
    case "today":
      return t("dateToday");
    case "tomorrow":
      return t("dateTomorrow");
    case "week":
      return t("dateNext7");
    case "later":
      return t("dateLater");
    default:
      return t("dateNone");
  }
}
function letterKey(raw) {
  const text = textValues(raw).join(", ").trim();
  if (!text) return NO_VALUE;
  const first = [...text][0];
  return /[\p{L}\p{N}]/u.test(first) ? first.toLocaleUpperCase() : "#";
}
function statusGroupKey(raw, options) {
  if (!asList(raw).length) return NO_VALUE;
  const o = statusOption(options, raw);
  return o ? groupOf(o) : NO_VALUE;
}
function statusGroupSample(group, options) {
  return byGroup(options).find((o) => groupOf(o) === group)?.name ?? null;
}
function statusGroupOrder(seen, descending = false) {
  const keys = new Set(seen);
  const rest = [...STATUS_GROUPS];
  if (descending) rest.reverse();
  return keys.has(NO_VALUE) ? [...rest, NO_VALUE] : rest;
}
function movedValue(raw, type, from, to, sample, linkKey) {
  if (type === "checkbox") return to === "true";
  if (type === "multi" || type === "tags" || type === "relation") {
    const kept = asList(raw).filter((v) => {
      const keys = valueKeys(v, type, linkKey);
      return !(from !== NO_VALUE && keys.some((k) => k.key === from));
    });
    if (to !== NO_VALUE && !kept.some((v) => valueKeys(v, type, linkKey).some((k) => k.key === to)))
      kept.push(sample ?? to);
    if (type === "relation") return kept.length > 1 ? kept : kept[0] ?? null;
    return kept.length ? kept : null;
  }
  if (to === NO_VALUE) return null;
  if (sample !== void 0 && sample !== null) return sample;
  if (type === "number") return Number(to);
  return to;
}
var DATE_BUCKETS = ["overdue", "today", "tomorrow", "week", "later", NO_VALUE];
function dateBucket(raw, today) {
  const d = parseCivil(asList(raw)[0]);
  if (!d) return NO_VALUE;
  const diff = dayNumber(d) - dayNumber(today);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff <= 7) return "week";
  return "later";
}
function bucketDate(bucket, today) {
  const shift = { overdue: -1, today: 0, tomorrow: 1, week: 2, later: 8 };
  return bucket in shift ? civilText(addDays(today, shift[bucket])) : null;
}

// vendor/buba-obsidian/src/core/bases/conditional.ts
var RULE_OPS = [
  "is",
  "isNot",
  "contains",
  "notContains",
  "gt",
  "gte",
  "lt",
  "lte",
  "before",
  "after",
  "onOrBefore",
  "onOrAfter",
  "checked",
  "unchecked",
  "isEmpty",
  "isNotEmpty",
  // Status: by group ("not done" without naming every option).
  "inGroup",
  "notInGroup",
  // Date helpers (stage 4): this calendar week, today and the next 7 days, before today and not done.
  "thisWeek",
  "next7",
  "overdue",
  // The view filter as in Notion (block B, 30.10): text by its start or end; a date between two days, or in a
  // period relative to today (`value` — `this:week`, `past:month`…, calendar.ts).
  "startsWith",
  "endsWith",
  "between",
  "relative"
];
var OPTION_COLOR = "option";
var RULES_MAX = 50;
var HEX2 = /^#[0-9a-f]{6}$/i;
function opsFor(type) {
  switch (type) {
    case "checkbox":
      return ["checked", "unchecked"];
    case "number":
      return ["is", "isNot", "gt", "gte", "lt", "lte", "isEmpty", "isNotEmpty"];
    case "select":
      return ["is", "isNot", "isEmpty", "isNotEmpty"];
    case "multi":
    case "tags":
    case "relation":
    case "files":
      return ["contains", "notContains", "isEmpty", "isNotEmpty"];
    case "date":
      return [
        "is",
        "before",
        "after",
        "onOrBefore",
        "onOrAfter",
        "thisWeek",
        "next7",
        "overdue",
        "isEmpty",
        "isNotEmpty"
      ];
    // «Created», «Last edited» (G22): dates of the past — «next 7 days» and «overdue» look ahead.
    case "created":
    case "edited":
      return ["is", "before", "after", "onOrBefore", "onOrAfter", "thisWeek", "isEmpty", "isNotEmpty"];
    case "status":
      return ["is", "isNot", "inGroup", "notInGroup", "isEmpty", "isNotEmpty"];
    case "priority":
      return ["is", "isNot", "isEmpty", "isNotEmpty"];
    case "rollup":
      return ["gt", "gte", "lt", "lte", "is", "isNot", "isEmpty", "isNotEmpty"];
    default:
      return ["is", "isNot", "contains", "notContains", "isEmpty", "isNotEmpty"];
  }
}
function needsValue(op) {
  return !["checked", "unchecked", "isEmpty", "isNotEmpty", "thisWeek", "next7", "overdue"].includes(op);
}
function isRuleColor(value) {
  return typeof value === "string" && // Own keys only: `in` took "constructor" and "__proto__" for colours (review 2B, C-3).
  (value === OPTION_COLOR || optionColorName(value) !== null || HEX2.test(value));
}
var fold2 = (s) => s.trim().toLocaleLowerCase();
function texts(raw) {
  const out = [];
  for (const v of asList(raw)) {
    const link = parseLink(v);
    if (link) {
      out.push(link.path, link.path.replace(/\.md$/, "").split("/").pop() ?? "");
      if (link.label) out.push(link.label);
    } else if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out.push(String(v));
  }
  return out.map(fold2).filter(Boolean);
}
function asNumber(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return null;
}
function ruleDay(value, today) {
  const t5 = dayNumber(today);
  if (value === "today") return t5;
  if (value === "tomorrow") return t5 + 1;
  if (value === "yesterday") return t5 - 1;
  const d = parseCivil(value);
  return d ? dayNumber(d) : null;
}
function matchRule(rule, raw, fieldType, today, ctx = {}) {
  const { op } = rule;
  const type = fieldType === "created" || fieldType === "edited" ? "date" : fieldType;
  if (op === "isEmpty") return type === "checkbox" ? raw !== true : isEmpty(raw);
  if (op === "isNotEmpty") return type === "checkbox" ? raw === true : !isEmpty(raw);
  if (op === "checked") return raw === true;
  if (op === "unchecked") return raw !== true;
  if (op === "thisWeek" || op === "next7" || op === "overdue") {
    const d = parseCivil(asList(raw)[0]);
    if (!d) return false;
    const day = dayNumber(d);
    const now = dayNumber(today);
    if (op === "next7") return day >= now && day <= now + 7;
    if (op === "overdue") return day < now && ctx.rowDone !== true;
    const start = now - (new Date(Date.UTC(today.year, today.month - 1, today.day)).getUTCDay() - weekStart(ctx.language ?? "ru") + 7) % 7;
    return day >= start && day < start + 7;
  }
  const value = rule.value;
  if (value === void 0 || value === "") return false;
  if (op === "relative" || op === "between") {
    const d = parseCivil(asList(raw)[0]);
    if (!d) return false;
    const day = dayNumber(d);
    let range = null;
    if (op === "relative") {
      const period = parseRelPeriod(value);
      if (period) range = relRange(period, today, weekStart(ctx.language ?? "ru"));
    } else range = betweenDays(value, today);
    if (!range) return false;
    return day >= Math.min(range[0], range[1]) && day <= Math.max(range[0], range[1]);
  }
  if (op === "inGroup" || op === "notInGroup") {
    const g = valueGroup(ctx.options, raw);
    return op === "inGroup" ? g === value : g !== value;
  }
  if (type === "priority" && (op === "is" || op === "isNot")) {
    const same = parsePriority(raw) === parsePriority(value);
    return op === "is" ? same : !same;
  }
  if (type === "number" || op === "gt" || op === "gte" || op === "lt" || op === "lte") {
    const a = asNumber(asList(raw)[0]);
    const b = asNumber(value);
    if (b === null) return false;
    if (a === null) return op === "isNot";
    switch (op) {
      case "is":
        return a === b;
      case "isNot":
        return a !== b;
      case "gt":
        return a > b;
      case "gte":
        return a >= b;
      case "lt":
        return a < b;
      case "lte":
        return a <= b;
      default:
        return false;
    }
  }
  if (type === "date") {
    const want2 = ruleDay(value, today);
    const d = parseCivil(asList(raw)[0]);
    if (want2 === null) return false;
    if (!d) return false;
    const day = dayNumber(d);
    switch (op) {
      case "is":
        return day === want2;
      case "before":
        return day < want2;
      case "after":
        return day > want2;
      case "onOrBefore":
        return day <= want2;
      case "onOrAfter":
        return day >= want2;
      default:
        return false;
    }
  }
  const have = texts(raw);
  const want = fold2(String(value));
  switch (op) {
    case "is":
      return have.length > 0 && type !== "multi" && type !== "tags" ? have.includes(want) : have.length === 1 && have[0] === want;
    case "isNot":
      return !(have.length > 0 && have.includes(want));
    case "contains":
      return type === "multi" || type === "tags" || type === "relation" || type === "files" ? have.includes(want) : have.some((h) => h.includes(want));
    case "notContains":
      return type === "multi" || type === "tags" || type === "relation" || type === "files" ? !have.includes(want) : !have.some((h) => h.includes(want));
    case "startsWith":
      return have.some((h) => h.startsWith(want));
    case "endsWith":
      return have.some((h) => h.endsWith(want));
    default:
      return false;
  }
}
function betweenDays(value, today) {
  if (typeof value !== "string") return null;
  const [a, b] = value.split("/");
  const from = ruleDay(a, today);
  const to = ruleDay(b, today);
  return from === null || to === null ? null : [from, to];
}
function isRuleOp(op) {
  return RULE_OPS.includes(op);
}
function firstMatch(rules, read, today, row = {}) {
  for (const rule of rules) {
    const { raw, type, options } = read(rule.prop);
    if (!matchRule(rule, raw, type, today, { ...row, options })) continue;
    const values = textValues(raw);
    const option = rule.value !== void 0 && (rule.op === "is" || rule.op === "contains") ? values.find((v) => fold2(v) === fold2(String(rule.value))) ?? values[0] ?? null : values[0] ?? null;
    if (rule.color === OPTION_COLOR && option === null) continue;
    return { rule, option };
  }
  return null;
}
function hitColor(hit, optionColor) {
  if (hit.rule.color !== OPTION_COLOR) return hit.rule.color;
  return hit.option === null ? null : optionColor(hit.rule.prop, hit.option);
}

// vendor/buba-obsidian/src/core/i18n/dict/bases-stamps.ts
var en3 = {
  typeCreated: "Created time",
  typeEdited: "Last edited time",
  stampNotEdited: "\xAB{name}\xBB is set by Buba itself: it cannot be changed.",
  stampOnlyOne: "The base has \xAB{name}\xBB already.",
  stampHint: "Set by Buba itself when a row is made or changed: in a cell, on its page, by an agent.",
  stampTypeFixed: "The type of this property does not change.",
  stampDeleteText: "The property leaves the base. The times stay in the rows: add \xAB{type}\xBB again and it shows them as before.",
  stampDeleteButton: "Delete",
  stampDeleted: "Property \xAB{name}\xBB deleted; the times in the rows are kept",
  stampOnlyEmpty: "\xAB{name}\xBB holds values: they do not turn into times. Add \xAB{type}\xBB as a new property.",
  stampOnlyPlain: "\xAB{name}\xBB has options, links or a formula set up: they would be lost. Add \xAB{type}\xBB as a new property.",
  stampMade: "\xAB{name}\xBB is \xAB{type}\xBB now.",
  backupStamps: "Time stamps Sync wrote twice into rows of \xAB{base}\xBB",
  holdWhatStamps: "the repair of time stamps Sync wrote twice into rows",
  rowRepairedNames: "Sync merged a row into a form that could not be read \u2014 \xAB{kept}\xBB kept, the name before, \xAB{other}\xBB, is among its aliases; to undo: \xABRestore bases data from a copy\xBB",
  rowsRepaired: {
    one: "Sync merged {count} row into a form that could not be read \u2014 fixed, the text before: \xABRestore bases data from a copy\xBB",
    other: "Sync merged {count} rows into a form that could not be read \u2014 fixed, the text before: \xABRestore bases data from a copy\xBB"
  }
};
var strings4 = {
  en: en3,
  ru: {
    typeCreated: "\u0421\u043E\u0437\u0434\u0430\u043D\u043E",
    typeEdited: "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u043E",
    stampNotEdited: "\xAB{name}\xBB \u0411\u0443\u0431\u0430 \u0441\u0442\u0430\u0432\u0438\u0442 \u0441\u0430\u043C\u0430: \u0435\u0433\u043E \u043D\u0435\u043B\u044C\u0437\u044F \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C.",
    stampOnlyOne: "\u0412 \u0431\u0430\u0437\u0435 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \xAB{name}\xBB.",
    stampHint: "\u0411\u0443\u0431\u0430 \u0441\u0442\u0430\u0432\u0438\u0442 \u0441\u0430\u043C\u0430, \u043A\u043E\u0433\u0434\u0430 \u0441\u0442\u0440\u043E\u043A\u0443 \u0441\u043E\u0437\u0434\u0430\u044E\u0442 \u0438\u043B\u0438 \u043C\u0435\u043D\u044F\u044E\u0442: \u0432 \u044F\u0447\u0435\u0439\u043A\u0435, \u043D\u0430 \u0435\u0451 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435, \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \u0430\u0433\u0435\u043D\u0442\u0430.",
    stampTypeFixed: "\u0422\u0438\u043F \u044D\u0442\u043E\u0433\u043E \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F.",
    stampDeleteText: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \u0443\u0439\u0434\u0451\u0442 \u0438\u0437 \u0431\u0430\u0437\u044B. \u0412\u0440\u0435\u043C\u044F \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0432 \u0441\u0442\u0440\u043E\u043A\u0430\u0445: \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \xAB{type}\xBB \u0441\u043D\u043E\u0432\u0430 \u2014 \u0438 \u043E\u043D\u043E \u043F\u043E\u043A\u0430\u0436\u0435\u0442 \u0435\u0433\u043E \u043A\u0430\u043A \u0440\u0430\u043D\u044C\u0448\u0435.",
    stampDeleteButton: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
    stampDeleted: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0443\u0434\u0430\u043B\u0435\u043D\u043E; \u0432\u0440\u0435\u043C\u044F \u0432 \u0441\u0442\u0440\u043E\u043A\u0430\u0445 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E",
    stampOnlyEmpty: "\u0412 \xAB{name}\xBB \u0435\u0441\u0442\u044C \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F: \u043E\u043D\u0438 \u043D\u0435 \u0441\u0442\u0430\u043D\u0443\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0435\u043C. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \xAB{type}\xBB \u043D\u043E\u0432\u044B\u043C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E\u043C.",
    stampOnlyPlain: "\u0412 \xAB{name}\xBB \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u044B \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B, \u0441\u0432\u044F\u0437\u044C \u0438\u043B\u0438 \u0444\u043E\u0440\u043C\u0443\u043B\u0430: \u043E\u043D\u0438 \u043F\u0440\u043E\u043F\u0430\u043B\u0438 \u0431\u044B. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \xAB{type}\xBB \u043D\u043E\u0432\u044B\u043C \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E\u043C.",
    stampMade: "\xAB{name}\xBB \u0442\u0435\u043F\u0435\u0440\u044C \xAB{type}\xBB.",
    backupStamps: "\u041E\u0442\u043C\u0435\u0442\u043A\u0438 \u0432\u0440\u0435\u043C\u0435\u043D\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 Sync \u0437\u0430\u043F\u0438\u0441\u0430\u043B \u0434\u0432\u0430\u0436\u0434\u044B \u0432 \u0441\u0442\u0440\u043E\u043A\u0438 \xAB{base}\xBB",
    holdWhatStamps: "\u043F\u043E\u0447\u0438\u043D\u043A\u0430 \u043E\u0442\u043C\u0435\u0442\u043E\u043A \u0432\u0440\u0435\u043C\u0435\u043D\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 Sync \u0437\u0430\u043F\u0438\u0441\u0430\u043B \u0432 \u0441\u0442\u0440\u043E\u043A\u0438 \u0434\u0432\u0430\u0436\u0434\u044B",
    rowRepairedNames: "\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0441\u043A\u043B\u0435\u0438\u043B\u0430 \u0441\u0442\u0440\u043E\u043A\u0443: \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E \xAB{kept}\xBB, \u043F\u0440\u0435\u0436\u043D\u0435\u0435 \u0438\u043C\u044F \xAB{other}\xBB \u2014 \u0432 \u043F\u0441\u0435\u0432\u0434\u043E\u043D\u0438\u043C\u0430\u0445; \u0432\u0435\u0440\u043D\u0443\u0442\u044C \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB",
    rowsRepaired: {
      one: "\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0441\u043A\u043B\u0435\u0438\u043B\u0430 {count} \u0441\u0442\u0440\u043E\u043A\u0443 \u2014 \u0438\u0441\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E, \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u0432\u0438\u0434 \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB",
      few: "\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0441\u043A\u043B\u0435\u0438\u043B\u0430 {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u2014 \u0438\u0441\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E, \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u0432\u0438\u0434 \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB",
      many: "\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0441\u043A\u043B\u0435\u0438\u043B\u0430 {count} \u0441\u0442\u0440\u043E\u043A \u2014 \u0438\u0441\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E, \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u0432\u0438\u0434 \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB",
      other: "\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0441\u043A\u043B\u0435\u0438\u043B\u0430 {count} \u0441\u0442\u0440\u043E\u043A\u0438 \u2014 \u0438\u0441\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E, \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u0432\u0438\u0434 \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \xAB\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0411\u0430\u0437 \u0438\u0437 \u043A\u043E\u043F\u0438\u0438\xBB"
    }
  }
};
var t3 = translator(strings4);

// vendor/buba-obsidian/src/core/i18n/dict/bases-roles.ts
var en4 = {
  typeUid: "Unique identifier",
  uidNotEdited: "\xAB{name}\xBB is given by Buba: it cannot be changed.",
  backupNumbers: "Numbers given to the rows of \xAB{base}\xBB",
  roleNumber: "ID",
  roleBlocks: "Blocks",
  roleBlockedBy: "Blocked by",
  roleDuplicateOf: "Duplicate of",
  roleDuplicates: "Duplicates",
  roleRelated: "Related to",
  roleRelatedFrom: "Related from",
  rolePr: "PR",
  roleBranch: "Branch",
  roleProof: "Proof",
  roleType: "Type",
  roleFieldDelete: "\xAB{name}\xBB is a field of the base\u2019s role \xAB{role}\xBB: it is not deleted while the role is on.",
  roleFieldType: "\xAB{name}\xBB is a field of the base\u2019s role \xAB{role}\xBB: its type does not change while the role is on.",
  roleTasks: "Tasks",
  roleProjects: "Projects",
  roleAreas: "Areas",
  partAssignee: "Assignee",
  partLead: "Lead",
  roleMenu: "Base role",
  roleTitle: "Base role",
  roleLabel: "Role",
  roleDesc: "Makes the base tasks, projects or areas: the fields the role needs are found or added, the history of changes is kept.",
  roleNone: "None",
  roleOnDesc: "The fields of the role are not deleted and keep their type while it is on.",
  roleLetters: "ID prefix",
  roleLettersDesc: "Tasks get IDs like {example}. Links using previous prefixes still open.",
  rolePrefixForm: "From 1 to 7 capital Latin letters and digits, a letter first.",
  rolePrefixTaken: "\xAB{letters}\xBB are taken by another base.",
  roleDev: "For development",
  roleDevDesc: "Adds the statuses Triage, Paused, In Review, Merged, Duplicate and the fields PR, Branch, Proof, Type, Duplicate of, Related to. Turned off, they stay.",
  roleHistory: "History of changes",
  roleHistoryDesc: "Who changed which field, from what to what, and when.",
  roleHistoryRole: "Always kept in a base with a role.",
  roleEnable: "Turn on",
  roleDisable: "Turn off the role",
  roleDisableTitle: "Turn off the role?",
  roleDisableText: "The fields, the numbers and the history stay; the base becomes an ordinary one.",
  roleOldTitle: "Older devices",
  roleOldAction: "Turn on \xAB{what}\xBB in \xAB{base}\xBB?",
  roleOldText: "Devices with Buba 1.4 or earlier will open this base read-only until Buba is updated on them. Nothing is lost: they see every row as it is.",
  roleOldButton: "Turn on",
  roleLost: "This base had a role or a history",
  roleLostDesc: "Its log keeps a history of its rows, but the base has neither now: an older Buba on another device may have turned them off. Turn them on again \u2014 the fields, numbers and history stay as they are.",
  roleIncomplete: "The role is incomplete: no field \xAB{name}\xBB.",
  roleRestore: "Restore the field",
  roleHolderHere: "Numbers are given by this device.",
  roleHolderThere: "Numbers are given by another device; this one takes them from its reserve.",
  roleHolderNone: "No device gives numbers yet.",
  roleHold: "Give numbers from this device",
  roleHoldDesc: "Choose the device you use most. The next number starts 400 above the last one.",
  roleSaved: "Role of \xAB{base}\xBB: \xAB{role}\xBB is on.",
  roleFailed: "The role was not changed: {error}",
  roleBlocked: "Blocked",
  roleBlockedBy2: "Blocked by {names}",
  uidTypeFixed: "\xABID\xBB is given by Buba: its type does not change.",
  uidOne: "A base has one \xABID\xBB.",
  uidCreatedAssignFailed: "The property \u201C{name}\u201D was saved. Assigning IDs from this device did not finish.",
  statusInbox: "Inbox",
  histTitle: "Title",
  histGoneField: "a deleted field",
  histChecked: "checked",
  histUnchecked: "unchecked",
  histNew: "created the row",
  histText: "edited the page text",
  histBack: "brought the row back",
  histDel: "deleted the row",
  histMoved: "moved the row to \xAB{base}\xBB",
  histRepair: "\xAB{field}\xBB fixed after a merge: {now}",
  histSet: "\xAB{field}\xBB: {was} \u2192 {now}",
  histOutside: "External edit",
  histBuba: "Buba",
  histOutsideMark: "changed outside Buba",
  histConcurrent: "concurrent edit",
  histAccepted: "accepted",
  histByCommand: "by command",
  histViaService: "through the service",
  histReverted: "reverted",
  histAgent: "Agent",
  histSkipField: "the agent\u2019s change of \xAB{field}\xBB was not applied",
  histSkipText: "the agent\u2019s change of the page text was not applied",
  histSkipAll: "the agent\u2019s change was not applied",
  histOverridden: "overridden by an edit",
  histRefused: "did not pass the check",
  histNoPlace: "text location missing",
  histBringBack: "Bring back \xAB{value}\xBB",
  histMore: { one: "{count} more change", other: "{count} more changes" },
  histShow: "History in the discussion",
  histFrom: "History is kept from {date}.",
  screenMine: "My tasks",
  taskViewsTitle: "Tasks",
  taskViewCreate: "Create view",
  taskViewName: "View name",
  taskViewSource: "Start from",
  taskViewAll: "All tasks",
  taskViewReset: "Reset settings",
  taskViewUnavailable: "Unavailable property",
  taskViewChanged: "The view changed in another window. Reopen its settings to continue.",
  screenInbox: "Inbox",
  screenWaiting: "Waiting for me",
  screenGroupProgress: "In progress",
  screenGroupTodo: "To do",
  screenGroupBacklog: "Backlog",
  screenSearch: "Find a task",
  screenBases: "Bases",
  screenAllBases: "All bases",
  screenEmptyMine: "Nothing is assigned to you.",
  screenEmptyInbox: "The inbox is empty.",
  screenEmptyWaiting: "Nothing is waiting for you.",
  screenNothingFound: "Nothing found.",
  screenNoRole: "No base has the role \xABTasks\xBB yet.",
  screenNoBase: "Make a base from the template \xABTasks\xBB and turn its role on: its tasks will show here.",
  screenTurnOn: "Turn the role on in \xAB{base}\xBB",
  screenCopyLink: "Copy link to this screen",
  cmdScreen: "Open \xAB{screen}\xBB",
  taskNotFound: "No task {number} in this vault."
};
var strings5 = {
  en: en4,
  ru: {
    typeUid: "\u0423\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440",
    uidNotEdited: "\xAB{name}\xBB \u0411\u0443\u0431\u0430 \u0432\u044B\u0434\u0430\u0451\u0442 \u0441\u0430\u043C\u0430: \u0435\u0433\u043E \u043D\u0435\u043B\u044C\u0437\u044F \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C.",
    backupNumbers: "ID, \u0432\u044B\u0434\u0430\u043D\u043D\u044B\u0435 \u0441\u0442\u0440\u043E\u043A\u0430\u043C \xAB{base}\xBB",
    roleNumber: "ID",
    roleBlocks: "\u0411\u043B\u043E\u043A\u0438\u0440\u0443\u0435\u0442",
    roleBlockedBy: "\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u0430",
    roleDuplicateOf: "\u0414\u0443\u0431\u043B\u0438\u043A\u0430\u0442",
    roleDuplicates: "\u0414\u0443\u0431\u043B\u0438\u043A\u0430\u0442\u044B",
    roleRelated: "\u0421\u0432\u044F\u0437\u0430\u043D\u0430 \u0441",
    roleRelatedFrom: "\u0421\u0432\u044F\u0437\u0430\u043D\u044B \u0441 \u043D\u0435\u0439",
    rolePr: "PR",
    roleBranch: "\u0412\u0435\u0442\u043A\u0430",
    roleProof: "\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430",
    roleType: "\u0422\u0438\u043F",
    roleFieldDelete: "\xAB{name}\xBB \u2014 \u043F\u043E\u043B\u0435 \u0440\u043E\u043B\u0438 \u0431\u0430\u0437\u044B \xAB{role}\xBB: \u043F\u043E\u043A\u0430 \u0440\u043E\u043B\u044C \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430, \u0435\u0433\u043E \u043D\u0435\u043B\u044C\u0437\u044F \u0443\u0434\u0430\u043B\u0438\u0442\u044C.",
    roleFieldType: "\xAB{name}\xBB \u2014 \u043F\u043E\u043B\u0435 \u0440\u043E\u043B\u0438 \u0431\u0430\u0437\u044B \xAB{role}\xBB: \u043F\u043E\u043A\u0430 \u0440\u043E\u043B\u044C \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430, \u0435\u0433\u043E \u0442\u0438\u043F \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F.",
    roleTasks: "\u0417\u0430\u0434\u0430\u0447\u0438",
    roleProjects: "\u041F\u0440\u043E\u0435\u043A\u0442\u044B",
    roleAreas: "\u041E\u0431\u043B\u0430\u0441\u0442\u0438",
    partAssignee: "\u0418\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C",
    partLead: "\u0412\u0435\u0434\u0443\u0449\u0438\u0439",
    roleMenu: "\u0420\u043E\u043B\u044C \u0431\u0430\u0437\u044B",
    roleTitle: "\u0420\u043E\u043B\u044C \u0431\u0430\u0437\u044B",
    roleLabel: "\u0420\u043E\u043B\u044C",
    roleDesc: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0437\u0430\u0434\u0430\u0447\u0438, \u043F\u0440\u043E\u0435\u043A\u0442\u044B \u0438\u043B\u0438 \u043E\u0431\u043B\u0430\u0441\u0442\u0438. \u0411\u0443\u0431\u0430 \u0434\u043E\u0431\u0430\u0432\u0438\u0442 \u043D\u0435\u0434\u043E\u0441\u0442\u0430\u044E\u0449\u0438\u0435 \u043F\u043E\u043B\u044F \u0438 \u0432\u043A\u043B\u044E\u0447\u0438\u0442 \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0439.",
    roleNone: "\u041D\u0435\u0442",
    roleOnDesc: "\u041F\u043E\u043A\u0430 \u0440\u043E\u043B\u044C \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430, \u0435\u0451 \u043F\u043E\u043B\u044F \u043D\u0435 \u0443\u0434\u0430\u043B\u044F\u044E\u0442\u0441\u044F \u0438 \u043D\u0435 \u043C\u0435\u043D\u044F\u044E\u0442 \u0442\u0438\u043F.",
    roleLetters: "\u041F\u0440\u0435\u0444\u0438\u043A\u0441 ID",
    roleLettersDesc: "\u0417\u0430\u0434\u0430\u0447\u0438 \u043F\u043E\u043B\u0443\u0447\u0430\u0442 ID \u0432\u0438\u0434\u0430 {example}. \u0421\u0441\u044B\u043B\u043A\u0438 \u0441 \u043F\u0440\u0435\u0436\u043D\u0438\u043C\u0438 \u0431\u0443\u043A\u0432\u0430\u043C\u0438 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u0442 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0442\u044C\u0441\u044F.",
    rolePrefixForm: "\u041E\u0442 1 \u0434\u043E 7 \u0437\u0430\u0433\u043B\u0430\u0432\u043D\u044B\u0445 \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0445 \u0431\u0443\u043A\u0432 \u0438 \u0446\u0438\u0444\u0440, \u043F\u0435\u0440\u0432\u0430\u044F \u2014 \u0431\u0443\u043A\u0432\u0430.",
    rolePrefixTaken: "\u0411\u0443\u043A\u0432\u044B \xAB{letters}\xBB \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442\u044B \u0434\u0440\u0443\u0433\u043E\u0439 \u0431\u0430\u0437\u043E\u0439.",
    roleDev: "\u0414\u043B\u044F \u0440\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u043A\u0438",
    roleDevDesc: "\u0414\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442 \u0441\u0442\u0430\u0442\u0443\u0441\u044B Triage, Paused, In Review, Merged, Duplicate \u0438 \u043F\u043E\u043B\u044F PR, \u0412\u0435\u0442\u043A\u0430, \u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430, \u0422\u0438\u043F, \u0414\u0443\u0431\u043B\u0438\u043A\u0430\u0442, \u0421\u0432\u044F\u0437\u0430\u043D\u0430 \u0441. \u0415\u0441\u043B\u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u2014 \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F.",
    roleHistory: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0439",
    roleHistoryDesc: "\u041A\u0442\u043E, \u043A\u0430\u043A\u043E\u0435 \u043F\u043E\u043B\u0435, \u0441 \u0447\u0435\u0433\u043E \u043D\u0430 \u0447\u0442\u043E \u0438 \u043A\u043E\u0433\u0434\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B.",
    roleHistoryRole: "\u0423 \u0431\u0430\u0437\u044B \u0441 \u0440\u043E\u043B\u044C\u044E \u0432\u0435\u0434\u0451\u0442\u0441\u044F \u0432\u0441\u0435\u0433\u0434\u0430.",
    roleEnable: "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C",
    roleDisable: "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0440\u043E\u043B\u044C",
    roleDisableTitle: "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0440\u043E\u043B\u044C?",
    roleDisableText: "\u041F\u043E\u043B\u044F, ID \u0438 \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F; \u0431\u0430\u0437\u0430 \u0441\u0442\u0430\u043D\u0435\u0442 \u043E\u0431\u044B\u0447\u043D\u043E\u0439.",
    roleOldTitle: "\u0421\u0442\u0430\u0440\u044B\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430",
    roleOldAction: "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \xAB{what}\xBB \u0432 \u0431\u0430\u0437\u0435 \xAB{base}\xBB?",
    roleOldText: "\u041D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u0445 \u0441 \u0411\u0443\u0431\u043E\u0439 1.4 \u0438 \u0440\u0430\u043D\u044C\u0448\u0435 \u044D\u0442\u0430 \u0431\u0430\u0437\u0430 \u043E\u0442\u043A\u0440\u043E\u0435\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0447\u0442\u0435\u043D\u0438\u044F, \u043F\u043E\u043A\u0430 \u0442\u0430\u043C \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u044F\u0442 \u0411\u0443\u0431\u0443. \u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0442\u0435\u0440\u044F\u0435\u0442\u0441\u044F: \u0432\u0441\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u0432\u0438\u0434\u043D\u044B \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
    roleOldButton: "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C",
    roleLost: "\u0423 \u044D\u0442\u043E\u0439 \u0431\u0430\u0437\u044B \u0431\u044B\u043B\u0430 \u0440\u043E\u043B\u044C \u0438\u043B\u0438 \u0438\u0441\u0442\u043E\u0440\u0438\u044F",
    roleLostDesc: "\u0412 \u0435\u0451 \u0436\u0443\u0440\u043D\u0430\u043B\u0435 \u0435\u0441\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u0441\u0442\u0440\u043E\u043A, \u043D\u043E \u0441\u0435\u0439\u0447\u0430\u0441 \u0443 \u0431\u0430\u0437\u044B \u043D\u0435\u0442 \u043D\u0438 \u0440\u043E\u043B\u0438, \u043D\u0438 \u0438\u0441\u0442\u043E\u0440\u0438\u0438: \u0438\u0445 \u043C\u043E\u0433\u043B\u0430 \u0432\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043F\u0440\u0435\u0436\u043D\u044F\u044F \u0411\u0443\u0431\u0430 \u043D\u0430 \u0434\u0440\u0443\u0433\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435. \u0412\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0438\u0445 \u0441\u043D\u043E\u0432\u0430 \u2014 \u043F\u043E\u043B\u044F, ID \u0438 \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F \u043A\u0430\u043A \u0435\u0441\u0442\u044C.",
    roleIncomplete: "\u0420\u043E\u043B\u044C \u043D\u0435\u043F\u043E\u043B\u043D\u0430\u044F: \u043D\u0435\u0442 \u043F\u043E\u043B\u044F \xAB{name}\xBB.",
    roleRestore: "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u043E\u043B\u0435",
    roleHolderHere: "ID \u0432\u044B\u0434\u0430\u0451\u0442 \u044D\u0442\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E.",
    roleHolderThere: "ID \u0432\u044B\u0434\u0430\u0451\u0442 \u0434\u0440\u0443\u0433\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E; \u044D\u0442\u043E \u0431\u0435\u0440\u0451\u0442 \u0438\u0445 \u0438\u0437 \u0441\u0432\u043E\u0435\u0433\u043E \u0437\u0430\u043F\u0430\u0441\u0430.",
    roleHolderNone: "ID \u043F\u043E\u043A\u0430 \u043D\u0435 \u0432\u044B\u0434\u0430\u0451\u0442 \u043D\u0438 \u043E\u0434\u043D\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E.",
    roleHold: "\u0412\u044B\u0434\u0430\u0432\u0430\u0442\u044C ID \u0441 \u044D\u0442\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430",
    roleHoldDesc: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u0447\u0430\u0449\u0435 \u0432\u0441\u0435\u0433\u043E \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E. \u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 ID \u0431\u0443\u0434\u0435\u0442 \u043D\u0430 400 \u0431\u043E\u043B\u044C\u0448\u0435 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0433\u043E.",
    roleSaved: "\u0420\u043E\u043B\u044C \u0431\u0430\u0437\u044B \xAB{base}\xBB: \xAB{role}\xBB \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430.",
    roleFailed: "\u0420\u043E\u043B\u044C \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0430: {error}",
    roleBlocked: "\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u0430",
    roleBlockedBy2: "\u0417\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u0430: {names}",
    uidTypeFixed: "\xABID\xBB \u0432\u044B\u0434\u0430\u0451\u0442 \u0411\u0443\u0431\u0430: \u0435\u0433\u043E \u0442\u0438\u043F \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F.",
    uidOne: "\u0423 \u0431\u0430\u0437\u044B \u043E\u0434\u0438\u043D \xABID\xBB.",
    uidCreatedAssignFailed: "\u0421\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB{name}\xBB \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E. \u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0432\u044B\u0434\u0430\u0447\u0443 ID \u0441 \u044D\u0442\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C.",
    statusInbox: "\u0412\u0445\u043E\u0434\u044F\u0449\u0438\u0435",
    histTitle: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435",
    histGoneField: "\u0443\u0434\u0430\u043B\u0451\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435",
    histChecked: "\u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    histUnchecked: "\u043D\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
    histNew: "\u0441\u0442\u0440\u043E\u043A\u0430 \u0441\u043E\u0437\u0434\u0430\u043D\u0430",
    histText: "\u0442\u0435\u043A\u0441\u0442 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u0438\u0437\u043C\u0435\u043D\u0451\u043D",
    histBack: "\u0441\u0442\u0440\u043E\u043A\u0430 \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u0430",
    histDel: "\u0441\u0442\u0440\u043E\u043A\u0430 \u0443\u0434\u0430\u043B\u0435\u043D\u0430",
    histMoved: "\u0441\u0442\u0440\u043E\u043A\u0430 \u043F\u0435\u0440\u0435\u043D\u0435\u0441\u0435\u043D\u0430 \u0432 \xAB{base}\xBB",
    histRepair: "\xAB{field}\xBB \u0438\u0441\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u043F\u043E\u0441\u043B\u0435 \u0441\u043B\u0438\u044F\u043D\u0438\u044F: {now}",
    histSet: "\xAB{field}\xBB: {was} \u2192 {now}",
    histOutside: "\u0412\u043D\u0435\u0448\u043D\u044F\u044F \u043F\u0440\u0430\u0432\u043A\u0430",
    histBuba: "\u0411\u0443\u0431\u0430",
    histOutsideMark: "\u0438\u0437\u043C\u0435\u043D\u0435\u043D\u043E \u0432\u043D\u0435 \u0411\u0443\u0431\u044B",
    histConcurrent: "\u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u0430\u044F \u043F\u0440\u0430\u0432\u043A\u0430",
    histAccepted: "\u043F\u0440\u0438\u043D\u044F\u0442\u043E",
    histByCommand: "\u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u043C\u0430\u043D\u0434\u0443",
    histViaService: "\u0447\u0435\u0440\u0435\u0437 \u0441\u043B\u0443\u0436\u0431\u0443",
    histReverted: "\u0432\u043E\u0437\u0432\u0440\u0430\u0442",
    histAgent: "\u0410\u0433\u0435\u043D\u0442",
    histSkipField: "\u043F\u0440\u0430\u0432\u043A\u0430 \u0430\u0433\u0435\u043D\u0442\u0430 \u0432 \xAB{field}\xBB \u043D\u0435 \u0432\u043D\u0435\u0441\u0435\u043D\u0430",
    histSkipText: "\u043F\u0440\u0430\u0432\u043A\u0430 \u0430\u0433\u0435\u043D\u0442\u0430 \u0432 \u0442\u0435\u043A\u0441\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u043D\u0435 \u0432\u043D\u0435\u0441\u0435\u043D\u0430",
    histSkipAll: "\u043F\u0440\u0430\u0432\u043A\u0430 \u0430\u0433\u0435\u043D\u0442\u0430 \u043D\u0435 \u0432\u043D\u0435\u0441\u0435\u043D\u0430",
    histOverridden: "\u043F\u0435\u0440\u0435\u043A\u0440\u044B\u0442\u0430 \u0434\u0440\u0443\u0433\u043E\u0439 \u043F\u0440\u0430\u0432\u043A\u043E\u0439",
    histRefused: "\u043D\u0435 \u043F\u0440\u043E\u0448\u043B\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443",
    histNoPlace: "\u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C \u043C\u0435\u0441\u0442\u0430 \u0432 \u0442\u0435\u043A\u0441\u0442\u0435",
    histBringBack: "\u0412\u0435\u0440\u043D\u0443\u0442\u044C \xAB{value}\xBB",
    histMore: {
      one: "\u0435\u0449\u0451 {count} \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435",
      few: "\u0435\u0449\u0451 {count} \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F",
      many: "\u0435\u0449\u0451 {count} \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0439",
      other: "\u0435\u0449\u0451 {count} \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F"
    },
    histShow: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0432 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0438",
    histFrom: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0432\u0435\u0434\u0451\u0442\u0441\u044F \u0441 {date}.",
    screenMine: "\u041C\u043E\u0438 \u0437\u0430\u0434\u0430\u0447\u0438",
    taskViewsTitle: "\u0417\u0430\u0434\u0430\u0447\u0438",
    taskViewCreate: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0432\u0438\u0434",
    taskViewName: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0432\u0438\u0434\u0430",
    taskViewSource: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043D\u0430 \u043E\u0441\u043D\u043E\u0432\u0435",
    taskViewAll: "\u0412\u0441\u0435 \u0437\u0430\u0434\u0430\u0447\u0438",
    taskViewReset: "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438",
    taskViewUnavailable: "\u041D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0435 \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E",
    taskViewChanged: "\u0412\u0438\u0434 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F \u0432 \u0434\u0440\u0443\u0433\u043E\u043C \u043E\u043A\u043D\u0435. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0441\u043D\u043E\u0432\u0430.",
    screenInbox: "\u0412\u0445\u043E\u0434\u044F\u0449\u0438\u0435",
    screenWaiting: "\u0416\u0434\u0451\u0442 \u043C\u0435\u043D\u044F",
    screenGroupProgress: "\u0412 \u0440\u0430\u0431\u043E\u0442\u0435",
    screenGroupTodo: "\u041A \u0440\u0430\u0431\u043E\u0442\u0435",
    screenGroupBacklog: "\u0411\u044D\u043A\u043B\u043E\u0433",
    screenSearch: "\u041D\u0430\u0439\u0442\u0438 \u0437\u0430\u0434\u0430\u0447\u0443",
    screenBases: "\u0411\u0430\u0437\u044B",
    screenAllBases: "\u0412\u0441\u0435 \u0431\u0430\u0437\u044B",
    screenEmptyMine: "\u041D\u0430 \u0432\u0430\u0441 \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u043E.",
    screenEmptyInbox: "\u0412\u0445\u043E\u0434\u044F\u0449\u0438\u0445 \u0437\u0430\u0434\u0430\u0447 \u043D\u0435\u0442.",
    screenEmptyWaiting: "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0436\u0434\u0451\u0442 \u0432\u0430\u0441.",
    screenNothingFound: "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E.",
    screenNoRole: "\u041D\u0438 \u0443 \u043E\u0434\u043D\u043E\u0439 \u0431\u0430\u0437\u044B \u0435\u0449\u0451 \u043D\u0435\u0442 \u0440\u043E\u043B\u0438 \xAB\u0417\u0430\u0434\u0430\u0447\u0438\xBB.",
    screenNoBase: "\u0421\u0434\u0435\u043B\u0430\u0439\u0442\u0435 \u0431\u0430\u0437\u0443 \u0438\u0437 \u0448\u0430\u0431\u043B\u043E\u043D\u0430 \xAB\u0417\u0430\u0434\u0430\u0447\u0438\xBB \u0438 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0435\u0451 \u0440\u043E\u043B\u044C: \u0435\u0451 \u0437\u0430\u0434\u0430\u0447\u0438 \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u0437\u0434\u0435\u0441\u044C.",
    screenTurnOn: "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0440\u043E\u043B\u044C \u0432 \xAB{base}\xBB",
    screenCopyLink: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u044D\u043A\u0440\u0430\u043D",
    cmdScreen: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \xAB{screen}\xBB",
    taskNotFound: "\u0417\u0430\u0434\u0430\u0447\u0438 {number} \u0432 \u044D\u0442\u043E\u043C \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u043D\u0435\u0442."
  }
};
var t4 = translator(strings5);

// vendor/buba-obsidian/src/core/storage/types.ts
var JOURNAL_DIR = "__buba-data";
var COVERS_DIR = `${JOURNAL_DIR}/covers`;

// vendor/buba-obsidian/src/core/bases/fields.ts
var NUMBER_FORMATS = ["plain", "percent", ...CURRENCY_IDS];
var MENU_TYPE_GROUPS = [
  {
    key: "typesBasic",
    types: [
      "text",
      "number",
      "select",
      "multi",
      "status",
      "priority",
      "date",
      "people",
      "files",
      "checkbox",
      "url",
      "email",
      "phone"
    ]
  },
  { key: "typesAdvanced", types: ["relation", "rollup", "created", "edited", "uid", "mark"] }
];
var MENU_TYPES = MENU_TYPE_GROUPS.flatMap((g) => g.types);

// vendor/buba-obsidian/src/core/bases/filter-tree.ts
var FILTER_DEPTH = 2;
var FILTER_MAX = 50;
function filterOps(type) {
  switch (type) {
    case "checkbox":
      return ["checked", "unchecked"];
    case "number":
    case "rollup":
      return ["is", "isNot", "gt", "lt", "gte", "lte", "isEmpty", "isNotEmpty"];
    case "select":
    case "priority":
      return ["is", "isNot", "isEmpty", "isNotEmpty"];
    case "status":
      return ["is", "isNot", "inGroup", "notInGroup", "isEmpty", "isNotEmpty"];
    case "multi":
    case "tags":
    case "relation":
    case "files":
      return ["contains", "notContains", "isEmpty", "isNotEmpty"];
    case "date":
    case "created":
    case "edited":
      return [
        "is",
        "before",
        "after",
        "onOrBefore",
        "onOrAfter",
        "between",
        "relative",
        "isEmpty",
        "isNotEmpty"
      ];
    case "repeat":
      return ["isEmpty", "isNotEmpty"];
    default:
      return ["is", "isNot", "contains", "notContains", "startsWith", "endsWith", "isEmpty", "isNotEmpty"];
  }
}
var ME_VALUE = "@me";
function filterOpsOf(info) {
  if (info.people && (info.type === "select" || info.type === "multi"))
    return ["contains", "notContains", "isEmpty", "isNotEmpty"];
  return filterOps(info.type);
}
function isComplete(rule) {
  if (rule.text !== void 0) return true;
  if (!isRuleOp(rule.op)) return false;
  if (!needsValue(rule.op)) return true;
  if (rule.value === void 0 || rule.value === "") return false;
  if (rule.op === "between") {
    const [a, b] = String(rule.value).split("/");
    return !!a && !!b;
  }
  if (rule.op === "relative") return parseRelPeriod(rule.value) !== null;
  return true;
}
var Q = String.raw`"(?:[^"\\]|\\.)*"`;
var NAME = String.raw`[\p{L}_][\p{L}\p{N}_]*`;
var REF = String.raw`(?:note\[(${Q})\]|(note|file|formula)\.(${NAME})|(file|formula)\[(${Q})\]|(${NAME}))`;
var LIT = String.raw`(${Q}|-?\d+(?:\.\d+)?|true|false|link\(\s*${Q}\s*(?:,\s*${Q}\s*)?\)|date\(\s*${Q}\s*\)|today\(\)(?:\s*[+-]\s*"1 day")?)`;
var re = (body) => new RegExp(`^${body}$`, "u");
var P_EMPTY = re(String.raw`(!\s*)?(?:list\(\s*${REF}\s*\)|${REF})\.isEmpty\(\)`);
var P_DATE = re(String.raw`${REF}\.date\(\)\s*(==|<=|>=|<|>)\s*${LIT}`);
var P_BETWEEN = re(String.raw`${REF}\.date\(\)\s*>=\s*${LIT}\s*&&\s*${REF}\.date\(\)\s*<=\s*${LIT}`);
var P_CMP = re(String.raw`${REF}\s*(==|!=|<=|>=|<|>)\s*${LIT}`);
var P_HAS = re(String.raw`(!\s*)?(?:list\(\s*${REF}\s*\)|${REF})\.contains\(\s*${LIT}\s*\)`);
var P_NOT_HAS = re(
  String.raw`${REF}\.isEmpty\(\)\s*\|\|\s*!\s*(?:list\(\s*${REF}\s*\)|${REF})\.contains\(\s*${LIT}\s*\)`
);
var P_TEXT = re(
  String.raw`(!\s*)?${REF}(\.lower\(\))?\.(contains|startsWith|endsWith)\(\s*${LIT}(?:\.lower\(\))?\s*\)`
);
var P_NOT_TEXT = re(
  String.raw`${REF}\.isEmpty\(\)\s*\|\|\s*!\s*${REF}\.lower\(\)\.contains\(\s*${LIT}\.lower\(\)\s*\)`
);
function active(n) {
  if (n.kind === "raw") return false;
  if (n.kind === "rule")
    return isRuleOp(n.op) && isComplete(n) && (!needsValue(n.op) || n.value !== void 0);
  return n.items.some(active);
}
var rowName = (path) => path.replace(/\.md$/, "").split("/").pop() ?? path;
function readWithDerived(read, derived) {
  if (!derived) return read;
  return (prop) => {
    const own = read(prop);
    return own.raw === void 0 ? derived(prop) ?? own : own;
  };
}
function testNode(n, read, today, ctx) {
  if (n.kind === "group") return matchFilter(n, read, today, ctx);
  if (n.kind !== "rule" || !isRuleOp(n.op)) return true;
  const { raw, type, options, available, relationPath } = read(n.prop);
  if (available === false) return false;
  if (type === "relation" && relationPath && typeof n.value === "string" && (n.value.includes("/") || n.value.endsWith(".md"))) {
    const value2 = n.value.endsWith(".md") ? n.value : `${n.value}.md`;
    return matchRule({ op: n.op, value: value2 }, asList(raw).map(relationPath), type, today, { ...ctx, options });
  }
  const value = n.value === ME_VALUE ? ctx.me : type === "relation" && typeof n.value === "string" ? rowName(n.value) : n.value;
  return matchRule({ op: n.op, value }, raw, type, today, { ...ctx, options });
}
function matchFilter(tree, read, today, ctx = {}) {
  const items = tree.items.filter(active);
  if (!items.length) return true;
  const { derived, ...rule } = ctx;
  const value = readWithDerived(read, derived);
  const test = (n) => testNode(n, value, today, rule);
  if (tree.conj === "not") return !items.some(test);
  return tree.conj === "or" ? items.some(test) : items.every(test);
}

// vendor/buba-obsidian/src/core/bases/summaries.ts
var COUNTS = ["Count", "Filled", "Empty", "Unique", "PercentFilled", "PercentEmpty"];
var SUMMARY_SECTIONS = {
  number: [COUNTS, ["Sum", "Average", "Median", "Min", "Max", "Range"]],
  date: [COUNTS, ["Earliest", "Latest", "Range"]],
  checkbox: [["Count"], ["Checked", "Unchecked", "PercentChecked", "PercentUnchecked"]],
  other: [COUNTS]
};
function offers(kind, key) {
  return SUMMARY_SECTIONS[kind].some((section) => section.includes(key));
}
var fold3 = (v) => typeof v === "string" ? v.trim().toLocaleLowerCase() : JSON.stringify(v);
function num(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return null;
}
var exact = (n) => Number(n.toPrecision(15));
function minutesOf(v) {
  const d = parseCivil(v);
  return d ? dayNumber(d) * 1440 + (d.hour ?? 0) * 60 + (d.minute ?? 0) : null;
}
function summarize(key, values, kind) {
  if (!offers(kind, key)) return null;
  const rows = values.length;
  const count = (value) => ({ kind: "number", value, as: "count" });
  const share = (part) => rows ? { kind: "number", value: part / rows, as: "percent" } : null;
  const filled = values.filter((v) => !isEmpty(v)).length;
  const checked = values.filter((v) => v === true || v === "true").length;
  switch (key) {
    case "Count":
      return count(rows);
    case "Filled":
      return count(filled);
    case "Empty":
      return count(rows - filled);
    case "PercentFilled":
      return share(filled);
    case "PercentEmpty":
      return share(rows - filled);
    case "Unique": {
      const flat = values.flatMap((v) => asList(v)).filter((v) => !isEmpty(v));
      return count(new Set(flat.map(fold3)).size);
    }
    case "Checked":
      return count(checked);
    case "Unchecked":
      return count(rows - checked);
    case "PercentChecked":
      return share(checked);
    case "PercentUnchecked":
      return share(rows - checked);
  }
  if (kind === "date") {
    let first = null;
    let last = null;
    for (const v of values.flatMap((x) => asList(x))) {
      const at = minutesOf(v);
      if (at === null) continue;
      if (!first || at < first.at) first = { at, raw: String(v) };
      if (!last || at > last.at) last = { at, raw: String(v) };
    }
    if (!first || !last) return null;
    if (key === "Earliest") return { kind: "date", value: first.raw };
    if (key === "Latest") return { kind: "date", value: last.raw };
    return { kind: "span", minutes: last.at - first.at };
  }
  const nums = values.map(num).filter((n) => n !== null);
  if (!nums.length) return key === "Sum" ? { kind: "number", value: 0, as: "field" } : null;
  const field = (value) => ({ kind: "number", value: exact(value), as: "field" });
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  switch (key) {
    case "Sum":
      return field(sum);
    case "Average":
      return field(sum / nums.length);
    case "Median": {
      const mid = Math.floor(sorted.length / 2);
      return field(sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
    }
    case "Min":
      return field(sorted[0]);
    case "Max":
      return field(sorted[sorted.length - 1]);
    case "Range":
      return field(sorted[sorted.length - 1] - sorted[0]);
  }
  return null;
}

// vendor/buba-obsidian/src/core/bases/subitems.ts
var MAX_DEPTH = 8;
function nest(items, keyOf, parentOf, isOpen) {
  const byKey = /* @__PURE__ */ new Map();
  for (const it of items) byKey.set(keyOf(it), it);
  const children = /* @__PURE__ */ new Map();
  const roots = [];
  for (const it of items) {
    const p = parentOf(it);
    if (p && p !== keyOf(it) && byKey.has(p)) {
      let list = children.get(p);
      if (!list) children.set(p, list = []);
      list.push(it);
    } else roots.push(it);
  }
  const out = [];
  const placed = /* @__PURE__ */ new Set();
  const walk = (it, depth) => {
    const key = keyOf(it);
    if (placed.has(key)) return;
    placed.add(key);
    const kids = children.get(key) ?? [];
    const open = kids.length > 0 && isOpen(key);
    out.push({ item: it, depth: Math.min(depth, MAX_DEPTH), hasChildren: kids.length > 0, open });
    if (open) for (const k of kids) walk(k, depth + 1);
    else for (const k of kids) hide(k);
  };
  const hide = (it) => {
    const key = keyOf(it);
    if (placed.has(key)) return;
    placed.add(key);
    for (const k of children.get(key) ?? []) hide(k);
  };
  for (const r of roots) walk(r, 0);
  for (const it of items) if (!placed.has(keyOf(it))) walk(it, 0);
  return out;
}

// vendor/buba-obsidian/src/core/bases/rank.ts
var DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
var BASE = DIGITS.length;
var digit = (c) => c === void 0 ? -1 : DIGITS.indexOf(c);
function isRank(value) {
  return typeof value === "string" && /^[0-9a-z]*[1-9a-z]$/.test(value) && value.length <= 256;
}
function rankOf(rank, id) {
  return isRank(rank) ? rank : id;
}
function keyBetween(a, b) {
  const lo = a ?? "";
  if (b !== null && !(lo < b)) return null;
  let hi = b;
  let out = "";
  for (let i = 0; i < 200; i++) {
    const da = i < lo.length ? digit(lo[i]) : 0;
    if (hi !== null && i >= hi.length) return null;
    const db = hi === null ? BASE : digit(hi[i]);
    if (da < 0 || db < 0) return null;
    if (da === db) {
      out += DIGITS[da];
      continue;
    }
    if (db - da > 1) return out + DIGITS[Math.floor((da + db) / 2)];
    out += DIGITS[da];
    hi = null;
  }
  return null;
}
var ID_LENGTH = 15;
var PLAIN2 = /^[0-9a-z]+$/;
function keyAtEnd(prev) {
  return (prev ?? "0").padEnd(ID_LENGTH, "0") + "i";
}
function keyAfter(prev, next) {
  return next === null ? keyAtEnd(prev) : keyBetween(prev, next);
}
function spread(lo, hi, count) {
  const out = [];
  let prev = lo;
  for (let i = 0; i < count; i++) {
    const key = keyAfter(prev, hi);
    if (key === null) return null;
    out.push(key);
    prev = key;
  }
  return out;
}
function placeRows(order, moved, at) {
  const set = new Set(moved);
  const rest = order.filter((r) => !set.has(r.path));
  const out = /* @__PURE__ */ new Map();
  if (!rest.length) return out;
  let place = 0;
  for (let i = 0; i < Math.min(at, order.length); i++) if (!set.has(order[i].path)) place++;
  const ordered = order.filter((r) => set.has(r.path)).map((r) => r.path);
  const plain = (i) => PLAIN2.test(rest[i].key);
  let lo = place - 1;
  while (lo >= 0 && !plain(lo)) lo--;
  let hi = place;
  while (hi < rest.length && !plain(hi)) hi++;
  for (; ; ) {
    const paths = [
      ...rest.slice(lo + 1, place).map((r) => r.path),
      ...ordered,
      ...rest.slice(place, hi).map((r) => r.path)
    ];
    const keys = spread(
      lo >= 0 ? rest[lo].key : null,
      hi < rest.length ? rest[hi].key : null,
      paths.length
    );
    if (keys) {
      paths.forEach((p, i) => out.set(p, keys[i]));
      return out;
    }
    hi++;
    while (hi < rest.length && !plain(hi)) hi++;
  }
}
function byRank(items, key, path) {
  return items.map((item) => ({ item, k: key(item), p: path(item) })).sort((x, y) => x.k < y.k ? -1 : x.k > y.k ? 1 : x.p < y.p ? -1 : x.p > y.p ? 1 : 0).map((x) => x.item);
}

// vendor/buba-obsidian/src/core/bases/view-list.ts
function viewPlace(views, at) {
  return views[at.index]?.name === at.name ? at.index : -1;
}
function duplicatedView(views, at, copyName) {
  const i = viewPlace(views, at);
  if (i < 0) return [...views];
  const copy = structuredClone({ ...views[i], name: copyName });
  return [...views.slice(0, i + 1), copy, ...views.slice(i + 1)];
}
function withoutView(views, at) {
  const i = viewPlace(views, at);
  if (i < 0 || views.length < 2) return [...views];
  return views.filter((_, k) => k !== i);
}
function movedView(views, at, to) {
  const i = viewPlace(views, at);
  const out = [...views];
  if (i < 0) return out;
  const [v] = out.splice(i, 1);
  out.splice(Math.max(0, Math.min(to, out.length)), 0, v);
  return out;
}
export {
  DATE_BUCKETS,
  FILTER_DEPTH,
  FILTER_MAX,
  RULES_MAX,
  arrangeGroups,
  bucketDate,
  byRank,
  dateBucket,
  dateBucketLabel,
  datePeriodKey,
  datePeriodLabel,
  datePeriodStart,
  defaultGroupOrder,
  duplicatedView,
  filterOpsOf,
  firstMatch,
  groupRows,
  hitColor,
  isRuleColor,
  letterKey,
  matchFilter,
  matchRule,
  movedValue,
  movedView,
  needsValue,
  nest,
  offers,
  opsFor,
  optionColorCss,
  parseGroupPrefs,
  placeRows,
  rankOf,
  statusGroupKey,
  statusGroupOrder,
  statusGroupSample,
  summarize,
  valueKeys,
  weekStart,
  withoutView
};
