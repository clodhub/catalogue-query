import test from "node:test";
import * as module from "../implementation/server/index.mjs";
import {cases} from "./checks.mjs";
for(const [name,check] of Object.entries(cases)) test(name,()=>check(module));
