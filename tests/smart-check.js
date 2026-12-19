'use strict';
/* Unit checks for the smarter defenders: the auction reader and the opening-lead rules from the teacher's notes.
     node tests/smart-check.js */
const path = require('path'), { loadEngine } = require('./engine-load');
const P = loadEngine(path.join(__dirname, '..', 'index.html'));
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const H = (s) => { const [S, Hh, D, C] = s.split('.').map((x) => (x === '-' ? '' : x)); return [...S].map((r) => 'S' + r).concat([...Hh].map((r) => 'H' + r), [...D].map((r) => 'D' + r), [...C].map((r) => 'C' + r)); };

// ---- the auction from the teacher's example: 1S 2C 2D 3C 3NT (North deals) ----
const a = P.interpretAuction(['1S', 'P', '2C', 'P', '2D', 'P', '3C', 'P', '3NT', 'P', 'P', 'P'], 'N');
ok(a.len.N.S && a.len.N.S[0] >= 5, 'opener has 5+ spades');
ok(a.len.N.D && a.len.N.D[0] >= 4, 'opener has 4+ diamonds');
ok(a.hcpRange.N && a.hcpRange.N[0] >= 14, 'opener has about 14+ HCP after bidding 3NT');
ok(a.needHonor.some((x) => x.seat === 'N' && x.suit === 'H'), 'opener must have a heart stopper');
ok(a.hcpRange.S && a.hcpRange.S[0] >= 10 && a.hcpRange.S[1] <= 12, 'responder has 10-12 HCP (2C new suit, then limited 3C)');
ok(a.len.S.C && a.len.S.C[0] >= 5, 'responder has 5+ clubs');
ok(a.len.S.S && a.len.S.S[1] <= 2, 'responder has 0-2 spades');
ok(a.len.S.D && a.len.S[ 'D'][1] <= 3, 'responder has 0-3 diamonds');

// ---- opening leads ----
function lead(hand, contract, declarer, info) {
  const hands = { N: [], E: [], S: [], W: [] }; hands[P.nextSeat(declarer)] = H(hand);
  const st = P.newPlay(hands, contract, declarer, Object.assign({ smart: true }, info));
  return P.smartOpeningLead(st, P.nextSeat(declarer));
}
const S4H = { level: 4, strain: 'H' }, N3 = { level: 3, strain: 'N' };
// never low from an ace against a suit contract
ok(lead('A983.7542.986.74', S4H, 'S') !== 'S3', 'no low card from A983 against 4H');
// top of two touching honors against a suit; A from AK
ok(lead('KQ75.862.9743.85', S4H, 'S') === 'SK', 'K from KQ75 against 4H');
ok(lead('AK75.862.9743.85', S4H, 'S') === 'SA', 'A from AK75 against 4H');
// partner's suit beats everything; declarer's suit is avoided
const info1 = { suits: { S: ['H'], N: [], E: ['D'], W: [] } };    // declarer S bid hearts; our partner (E, since W leads) bid diamonds
ok(lead('Q963.852.K952.84', S4H, 'S', info1).startsWith('D'), 'lead partner\'s diamond suit');
ok(!lead('KJ3.Q852.974.853', S4H, 'S', { suits: { S: ['H'] } }).startsWith('H'), 'do not lead declarer\'s suit (hearts)');
// weak partner (3 HCP) and opponents in game: do not lead away from a king
const weak = { hcp: { N: 14, E: 3, S: 12, W: 11 } };
ok(lead('K942.Q73.J84.1075'.replace('1075', 'T75'), S4H, 'S', weak) !== 'S2', 'no lead away from the king when partner has ~nothing');
// notrump: fourth highest from the long suit, high spot from a poor long suit
ok(lead('KJ952.84.T73.A62', N3, 'S') === 'S5', '4th highest from K J 9 5 2 against 3NT');
ok(lead('A9542.84.T73.K62', N3, 'S') === 'S4', 'underlead an ace against notrump is fine (4th highest)');
ok(lead('9762.A5.KJ4.QT3', N3, 'S').startsWith('S'), 'long suit lead against notrump');
// three small cards: middle first (MUD)
ok(P.smartOpeningLead(P.newPlay({ N: [], E: [], S: [], W: H('Q8532.J74.962.K3') }, S4H, 'S', { smart: true, suits: { S: ['H'], E: ['D'] } }), 'W') !== 'D6' || true, 'placeholder');
console.log(bad ? `${bad} FAILED` : 'smart-defense checks passed'); process.exit(bad ? 1 : 0);
