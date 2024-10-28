declare type TableItemResults = {
  Items: Array<TableRow>;
  TotalCount?: number;
  Offset?: number;
  Limit?: number;
};
declare type TableRow = {
  RowItems: Array<TableItem>;
  RowIndication?: TableIndication;
};
declare type PageableResult<T> = {
  Items?: T[] | null;
  Limit?: number; // int32
  TotalCount?: number; // int32
  Offset?: number; // int32
};
declare enum TableIndication {}
declare type TableItem = {
  ValueString?: string;
  ValueTemplate?: TemplateResult;
  Label: string;
  MaxSize?: number;
  MinSize?: number;
  Title?: string | "";
};
declare class PropertyItemWithAll {
  ShowAlways: boolean;
  Value: string;
  Indication?: Indication;
  Hint?: string;
  Hide?: boolean;
  Editable?: boolean;
  Mandatory?: boolean;
  DatePicker?: DateInfo;
  ExtraHtml?: TemplateResult;
  SelectValues?: Array<SelectValue>;
  Loading?: boolean;
  Memo?: TextArea;
}
declare class PropertyItemWithLoader {
  Loading: boolean;
  ShowAlways?: boolean;
  Value?: string | null;
  Indication?: Indication /* int32 */;
  Hint?: string | null;
  Editable?: boolean;
  Mandatory?: boolean;
  SelectValues?: SelectValue[] | null;
}
