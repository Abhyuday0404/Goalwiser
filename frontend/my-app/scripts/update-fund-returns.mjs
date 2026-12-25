// Refreshes the fund bar on the home page: npm run funds
// Returns are worked out from AMFI prices published by mfapi.in.
import { writeFile } from 'node:fs/promises';

// The 10 largest equity and hybrid funds by average assets (AMFI, latest quarter as of
// December 2026), in order. Chosen by size, not returns. Review the list each quarter.
// Codes are AMFI codes for the direct plan, growth option.
const FUNDS = [
  [122639, 'Parag Parikh Flexi Cap'],
  [118955, 'HDFC Flexi Cap'],
  [118968, 'HDFC Balanced Advantage'],
  [118989, 'HDFC Mid Cap'],
  [119609, 'SBI Aggressive Hybrid'],
  [120334, 'ICICI Prudential Multi Asset Allocation'],
  [118778, 'Nippon India Small Cap'],
  [120586, 'ICICI Prudential Large Cap'],
  [119771, 'Kotak Arbitrage'],
  [120377, 'ICICI Prudential Balanced Advantage'],
];
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

// The service limits how often it can be asked, so go one at a time and back off
async function prices(path) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await wait(700 + attempt * 6000);
    const res = await fetch(`https://api.mfapi.in/mf/${path}`);
    if (res.ok) return res.json();
    if (res.status !== 429) throw new Error(`${path}: ${res.status}`);
  }
  throw new Error(`${path}: still refused, try again later`);
}

const funds = [];
let asOf = '';
for (const [code, name] of FUNDS) {
  const { meta, data } = await prices(`${code}/latest`);
  const [day, month, year] = data[0].date.split('-').map(Number);
  // Price that many years earlier, or on the last working day before
  const before = async (years) => {
    const end = Date.UTC(year - years, month - 1, day);
    const past = await prices(`${code}?startDate=${iso(end - 10 * DAY)}&endDate=${iso(end)}`);
    return Number(past.data[0].nav);
  };
  const now = Number(data[0].nav);
  const one = +((now / await before(1) - 1) * 100).toFixed(1);
  const five = +(((now / await before(5)) ** (1 / 5) - 1) * 100).toFixed(1);
  if (!Number.isFinite(one) || !Number.isFinite(five)) throw new Error(`${name}: missing price`);
  const date = iso(Date.UTC(year, month - 1, day));
  if (date > asOf) asOf = date;
  funds.push({ name, one, five });
  console.log(meta.scheme_name, date, one, five);
}
// Written only when every fund worked, so a failed run keeps the old figures
await writeFile(new URL('../src/lib/topFunds.json', import.meta.url), `${JSON.stringify({ asOf, funds }, null, 2)}\n`);
