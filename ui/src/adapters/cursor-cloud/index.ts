import type { UIAdapterModule } from "../types";
import { SchemaConfigFields } from "../schema-config-fields";
import {
  buildCursorCloudConfig,
  parseCursorCloudStdoutLine,
} from "@paperclipai/adapter-cursor-cloud/ui";
import { uiText } from "../../i18n/ui-text";

export const cursorCloudUIAdapter: UIAdapterModule = {
  type: "cursor_cloud",
  label: uiText("Cursor Cloud"),
  parseStdoutLine: parseCursorCloudStdoutLine,
  ConfigFields: SchemaConfigFields,
  buildAdapterConfig: buildCursorCloudConfig,
};
