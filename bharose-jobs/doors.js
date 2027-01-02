import { API } from "./config.js";
// The server part must run next to the database (Singapore). Anywhere else, each page waits for many long trips.
export const srv = (path) => API + (path || "?") + "&forceFunctionRegion=ap-southeast-1";
// The three doors of the main screen. Behind a door a person sees only what belongs to it.
// HINTS is the one switch for the small explanations on every page: make it false to take them all away at launch.
export const HINTS = true;
export const DOOR = {
  jobs: { n: ["భరోసే ఉద్యోగాలు", "Bharose Udyogalu"], i: "💼", a: "jobs", g: ["seek", "boss"], k: ["urgent", "resume"], ch: ["pharmacy", "nursing", "lab", "interview"], ci: ["health", "shift", "pharma", "nurse"], h: ["నెల జీతం: ఉద్యోగం కావాలి, ఉద్యోగం ఇస్తాను", "Monthly salary: I want a job, I give a job"] },
  work: { n: ["భరోసే వృత్తి పని", "Bharose Vrutti Pani"], i: "🛠️", a: "work", g: ["want", "have", "serv"], k: ["urgent", "service", "proof"], ch: ["trade"], ci: ["trade", "homework"], h: ["రోజు పని, ప్లంబర్, కరెంట్, ఇంటి పని", "Daily work, plumber, electrician, house work"] },
  biz: { n: ["భరోసే బిజినెస్", "Bharose Business"], i: "🏪", a: "business", g: ["biz"], k: ["urgent", "catalog"], ch: ["shop"], ci: ["shops", "sell"], h: ["షాప్, కేటలాగ్, సరుకు", "Shops, catalogs, stock"] },
};
const KEY = "bharose-door";
let door = "";
try { door = sessionStorage.getItem(KEY) || ""; } catch { /* private mode */ }
if (!Object.hasOwn(DOOR, door)) door = "";
export const big = () => door;
export const setBig = (d) => { door = Object.hasOwn(DOOR, d) ? d : ""; try { sessionStorage.setItem(KEY, door); } catch { /* private mode */ } };
// The door a channel, circle or group of posts belongs to.
export const doorOf = (kind, id) => Object.keys(DOOR).find((d) => DOOR[d][kind].includes(id)) || "";
