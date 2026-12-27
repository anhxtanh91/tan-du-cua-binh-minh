// Lập mặt bằng năm thành phố ở luồng nền: mỗi nơi mất tới cả giây tính toán, làm ở luồng chính thì game đứng hình.
import { makePlan as aurelia } from '../aurelia/plan.js';
import { makePlan as bengio } from '../bengio/plan.js';
import { makePlan as aethelport } from '../city/plan.js';
import { makePlan as dawnlight } from '../dawnlight/plan.js';
import { makePlan as sylvalen } from '../sylvalen/plan.js';

const MAKE = { aurelia, bengio, aethelport, dawnlight, sylvalen };
onmessage = ({ data: id }) => { try { postMessage({ id, plan: MAKE[id]() }); } catch (e) { postMessage({ id, error: String(e) }); } };
