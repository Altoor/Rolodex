import { builder } from "./builder";

import "./user/index";
import "./todo/index";
import "./ai/index";
import "./task/index";
import "./tool/index";
import "./evaluation/index";
import "./llmModel/index";
import "./file/index";
import "./appSettings/index";
import "./assisted/index";
import "./api/index";

export const schema = builder.toSchema();
