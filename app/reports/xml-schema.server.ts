import { SaxesParser } from "saxes";
import { maxXmlRows, reportStatuses, type XmlIssue } from "./contracts";

const required = [
  "email",
  "fullName",
  "categoryName",
  "eventId",
  "sessionId",
  "sessionStartAt",
  "status",
] as const;
const optional = ["phone", "code", "registeredAt", "checkInAt", "source"] as const;
const fields = [
  "email",
  "fullName",
  "phone",
  "categoryName",
  "eventId",
  "sessionId",
  "sessionStartAt",
  "status",
  "code",
  "registeredAt",
  "checkInAt",
  "source",
] as const;
type Field = (typeof fields)[number];
export type XmlRow = { line: number; column: number; values: Partial<Record<Field, string>> };
const ids = new Set<Field>(["eventId", "sessionId"]);
const dates = new Set<Field>(["sessionStartAt", "registeredAt", "checkInAt"]);
const types = (field: Field) =>
  ids.has(field)
    ? "xs:positiveInteger"
    : dates.has(field)
      ? "xs:dateTime"
      : field === "status"
        ? "registrationStatus"
        : "xs:string";

export const xmlSchema = `<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:simpleType name="registrationStatus"><xs:restriction base="xs:string">
    ${reportStatuses.map((status) => `<xs:enumeration value="${status}"/>`).join("\n    ")}
  </xs:restriction></xs:simpleType>
  <xs:element name="registrations"><xs:complexType><xs:sequence>
    <xs:element name="registration" minOccurs="0" maxOccurs="unbounded"><xs:complexType><xs:sequence>
      ${fields.map((field) => `<xs:element name="${field}" type="${types(field)}"${optional.some((name) => field === name) ? ' minOccurs="0"' : ""}/>`).join("\n      ")}
    </xs:sequence></xs:complexType></xs:element>
  </xs:sequence></xs:complexType></xs:element>
</xs:schema>
`;

export const xmlIssue = (field: string, message: string, line = 0, column = 0): XmlIssue => ({
  line,
  column,
  field,
  message,
});
export const schemaError = (message: string) => ({
  stage: "Schema" as const,
  errors: [xmlIssue("file", message)],
});

export function parseRegistrations(text: string): { rows: XmlRow[]; errors: XmlIssue[] } {
  const rows: XmlRow[] = [];
  const errors: XmlIssue[] = [];
  const parser = new SaxesParser({ xmlns: false });
  const stack: string[] = [];
  let row: XmlRow | undefined;
  let buffer = "";
  let previous = -1;
  let fieldLine = 0;
  let fieldColumn = 0;
  let root = false;

  function add(field: string, message: string, line = parser.line, column = parser.column) {
    errors.push(xmlIssue(field, message, line, column));
  }
  function stop(message: string) {
    throw new Error(message);
  }
  parser.on("doctype", () => stop("Tệp XML không được chứa DTD hoặc thực thể ngoài."));
  parser.on("xmldecl", (declaration) => {
    if (declaration.encoding && declaration.encoding.toUpperCase() !== "UTF-8")
      stop("Chỉ hỗ trợ XML UTF-8.");
  });
  parser.on("error", () => stop("XML sai cú pháp."));
  parser.on("opentag", (tag) => {
    stack.push(tag.name);
    if (stack.length > 3) stop("XML có phần tử lồng ngoài cấu trúc hỗ trợ.");
    if (Object.keys(tag.attributes).length)
      add(tag.name, "Không hỗ trợ thuộc tính trên phần tử này.");
    if (stack.length === 1) {
      root = tag.name === "registrations";
      if (!root) add(tag.name, "Phần tử gốc phải là registrations.");
    } else if (stack.length === 2) {
      if (tag.name !== "registration") add(tag.name, "Chỉ chấp nhận phần tử registration.");
      if (rows.length >= maxXmlRows) stop("Tệp có quá 2.000 lượt đăng ký.");
      row = { line: parser.line, column: parser.column, values: {} };
      previous = -1;
    } else {
      buffer = "";
      fieldLine = parser.line;
      fieldColumn = parser.column;
    }
  });
  function content(chunk: string) {
    if (stack.length === 3) buffer += chunk;
    else if (chunk.trim()) add(stack.at(-1) ?? "file", "Văn bản nằm ngoài trường dữ liệu.");
  }
  parser.on("text", content);
  parser.on("cdata", content);
  parser.on("closetag", (tag) => {
    if (stack.length === 3 && row) {
      const name = tag.name as Field;
      const index = fields.indexOf(name);
      if (index === -1) add(name, "Trường không thuộc schema.", fieldLine, fieldColumn);
      else if (Object.hasOwn(row.values, name))
        add(name, "Trường xuất hiện nhiều lần.", fieldLine, fieldColumn);
      else {
        if (index < previous)
          add(name, "Trường không đúng thứ tự trong schema.", fieldLine, fieldColumn);
        previous = Math.max(previous, index);
        const value = buffer.trim();
        row.values[name] = value;
        if (
          ids.has(name) &&
          (!/^\+?\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1)
        )
          add(name, "Cần số nguyên dương.", fieldLine, fieldColumn);
        if (
          dates.has(name) &&
          (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?$/.test(value) ||
            !Number.isFinite(Date.parse(value)))
        )
          add(name, "Cần thời điểm XML dateTime.", fieldLine, fieldColumn);
        if (name === "status" && !reportStatuses.some((status) => status === value))
          add(name, "Trạng thái không có trong schema.", fieldLine, fieldColumn);
      }
    } else if (stack.length === 2 && row) {
      for (const field of required)
        if (!Object.hasOwn(row.values, field))
          add(field, "Thiếu trường bắt buộc.", row.line, row.column);
      rows.push(row);
      row = undefined;
    }
    stack.pop();
  });

  try {
    parser.write(text).close();
  } catch (error) {
    return {
      rows: [],
      errors: [xmlIssue("file", error instanceof Error ? error.message : "Không đọc được XML.")],
    };
  }
  return {
    rows,
    errors:
      root || errors.length ? errors : [xmlIssue("file", "Tệp không có phần tử registrations.")],
  };
}
