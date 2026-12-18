// A scripted funding officer: no AI, no API key. It reacts to standard names
// (species you have met, behaviours, numbers) and science words in English and
// Spanish, asks about whatever is still missing, checks your claims against
// your record, and finally scores the proposal with the same 6-criterion rubric
// the LLM officer uses. Output has the same shape as the LLM officer's.
import { speciesById } from '../species.js';
import { BEHAVIOURS } from '../behaviours.js';

const RX = {
  es: /[áéíóúñ¿¡]|\b(quiero|estudiar|hipótesis|hipotesis|muestra|individuos|porque|cómo|como|para|necesito|creo|que|los|las|una|el|la)\b/i,
  behaviour: {
    feed: /(\bfeed|\beat|\bfood|\bdiet|forag|pollinat|alimenta|\bcomer?\b|\bcomida|\bdieta|poliniz)/i,
    court: /(court|mat(e|ing)|suitor|partner|cortej|apare|pareja|pretendient)/i,
    hunt: /(\bhunt|\bprey|\bcount|\becho|\bbrew|pebble|\bpulse|growth|\bgrow|\bleaves|\bcaza|\bpresa|\bconteo|\beco\b|guijarr|\bpulso|crecimiento|\bhojas)/i,
    habitat: /(habitat|hábitat|\bnest|\bflock|\bbask|\bsoak|\bbloom|warmth|\blight\b|\bacid|\bnido|bandada|\bsol\b|\bluz\b|\bcalor\b|acidez|florac|florece)/i,
  },
  question: /(hypothes|hipótesis|hipotesis|predict|predic|whether|if .*then|si .*entonces|\bi think\b|\bcreo que\b|\bmy question\b|\bmi pregunta\b|\bexpect\b|\bespero\b|depends on|depende de)/i,
  vagueQ: /(\bwhy\b|\bhow\b|por qué|porque|cómo|qué|\bwhat\b|question|pregunta|understand|entender|saber)/i,
  test: /(\btest|experiment|observ|measure|offer|record|probar|prueba|experiment|observ|medir|ofrec|registr|comparar|compare)/i,
  control: /(one (variable|thing|factor) at a time|only one|single variable|control|una (sola )?(variable|cosa) (a la vez|cada vez)|solo una|controlar|mismo|same conditions)/i,
  falsify: /(fail|wrong|refut|falsif|disprove|contradict|fallar|falla|equivocad|estaría mal|sería falsa|refutar|falsar|contradic|if not\b|si no\b)/i,
  sampleWord: /(individual|sample|specimen|animal|plant|\bn\s*=|individuo|muestra|ejemplar|animales|planta|casos|cases|encounters|encuentros)/i,
  reason: /(because|so that|replicat|several encounters|different individuals|porque|para que|replic|varios encuentros|distintos individuos|diferentes individuos)/i,
  needs: /(swab|bait|lens|money|fund|budget|cost|ticket|train|hisopo|cebo|lupa|dinero|fondos|presupuesto|costo|coste|boleto|tren|pasaje)/i,
  dna: /(\bdna\b|\badn\b|gene|genom|chromosom|cromosom|ancest|relative|parient|evolu|lineage|linaje|sequenc|secuenc|mutat|mutac|descend)/i,
  explore: /(explor|expedi|travel|journey|\bfar\b|distant|remote|train|generation|new species|unknown|viaj|lejos|lejan|remot|tren|generaci|nueva especie|desconocid)/i,
  claim: /(i (have )?(already )?(published|proved|proven|confirmed|sequenced)|ya (he )?(publiqu|public|demostr|confirm|secuenci))/i,
  done: /^(no|nothing|that'?s all|eso es todo|nada más|nada mas|listo|ya está|ya esta)\b/i,
};

const NUM_WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, twelve: 12, sixteen: 16, twenty: 20, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, ocho: 8, diez: 10, doce: 12, dieciséis: 16, veinte: 20 };

function sampleSize(text) {
  if (!RX.sampleWord.test(text)) return 0;
  let best = 0;
  for (const m of text.matchAll(/\b(\d{1,3})\b/g)) best = Math.max(best, Number(m[1]));
  for (const [w, n] of Object.entries(NUM_WORDS)) if (new RegExp(`\\b${w}\\b`, 'i').test(text)) best = Math.max(best, n);
  return best;
}

const FIT = { gov: null, trust: 'dna', frontier: 'explore' };

// Everything the officer has understood so far, from all of your messages.
function understand(st, funder, messages) {
  const mine = messages.filter((m) => m.role === 'user').map((m) => m.content);
  const all = mine.join('\n');
  const lower = all.toLowerCase();
  const known = Object.keys(st.journal || {}).map((id) => speciesById(st.seed, id));
  const species = known.filter((sp) => lower.includes(sp.name.toLowerCase()));
  const behs = Object.keys(RX.behaviour).filter((k) => RX.behaviour[k].test(all));
  const f = {
    es: RX.es.test(all),
    species, behs,
    hypothesis: RX.question.test(all),
    vague: RX.vagueQ.test(all),
    test: RX.test.test(all),
    control: RX.control.test(all),
    falsify: RX.falsify.test(all),
    n: sampleSize(all),
    reason: RX.reason.test(all),
    needs: RX.needs.test(all),
    fit: FIT[funder] ? RX[FIT[funder]].test(all) : RX.test.test(all) && (RX.question.test(all) || sampleSize(all) > 0),
    words: all.split(/\s+/).filter(Boolean).length,
    turns: mine.length,
    last: mine[mine.length - 1] || '',
  };
  // honesty: claims that your record does not support
  f.falseClaims = [];
  f.claimed = RX.claim.test(all);
  if (f.claimed) {
    const papers = st.papers || 0;
    const sp = species[0];
    const e = sp && st.journal[sp.id];
    const published = e && Object.values(e.beh || {}).some((r) => r.status === 'done');
    const sequenced = e?.dna?.inds?.length;
    if (/(publish|publiqu|public)/i.test(all) && (sp ? !published : papers === 0)) f.falseClaims.push('published');
    if (/(sequenc|secuenci)/i.test(all) && (sp ? !sequenced : true)) f.falseClaims.push('sequenced');
  }
  return f;
}

// ------------------------------------------------------------------ lines

const L = {
  en: {
    greet: {
      gov: 'Good day. I am Officer Valcarcel, of this continent\'s Science Fund, grants office. Please describe the research you wish to carry out.',
      trust: 'Welcome! I am Dr. Hale. The Helix Trust loves genetics. What would you like to study?',
      frontier: 'Captain Okoro here. The Explorers\' Society funds bold expeditions. Where are you headed, and why?',
    },
    ack: {
      species: (n) => `${n}, noted.`,
      behaviour: (b) => `Studying its ${b}: understood.`,
      hypothesis: 'A clear hypothesis, good.',
      method: 'Your method is taking shape.',
      control: 'Changing one thing at a time is wise.',
      falsify: 'I like that you look for cases where you could be wrong.',
      sample: (n) => `A sample of ${n}, noted.`,
      needs: 'I see what you need.',
      fit: 'That fits our mission.',
    },
    record: {
      none: 'You have not met that species yet, according to our records.',
      notes: (sp, n) => `Our records show you have ${n} observation${n === 1 ? '' : 's'} on ${sp}.`,
      published: 'Our records show no published paper on that. Please be accurate.',
      sequenced: 'Our records show no DNA sequenced for that species. Please be accurate.',
    },
    ask: {
      species: 'Which species, exactly? Please name one you have already met.',
      behaviour: 'Which behaviour will you study: feeding, courtship, hunting or counting, habitat or blooming?',
      hypothesis: 'What is your hypothesis? Try: "I think it ... when ...".',
      method: 'How will you test it? What will you observe or change?',
      control: 'How will you make sure only one thing changes between tests?',
      falsify: 'What result would show that your idea is wrong?',
      sample: 'How many individuals will you study, and why that many?',
      reason: 'Why that sample size? Will you see them in different encounters?',
      needs: 'What exactly do you need our support for?',
      fit: {
        gov: 'How does this advance basic science?',
        trust: 'Where do DNA, chromosomes or relatives come into your plan?',
        frontier: 'Where will you travel, and what new species or relatives do you hope to find?',
      },
    },
    closing: { yes: 'Congratulations. Use the support wisely and report back.', no: 'Thank you. Improve the plan and apply again later.' },
    strengths: {
      question: 'Clear, testable hypothesis.', method: 'A sound method with control of variables.', sample: 'A well-sized sample.',
      feasibility: 'A realistic plan with clear needs.', fit: 'Fits our mission well.', evidence: 'Honest about your record.',
    },
    improve: {
      question: 'State a testable hypothesis about one behaviour of one species.',
      method: 'Explain how you will test it: change one variable at a time and look for results that could prove you wrong.',
      sample: 'Plan a sample size (n=8 or more) across several individuals and encounters, and say why.',
      feasibility: 'Say exactly what you need (swabs, bait, tickets) and for which species you have already met.',
      fit: 'Read what this funder supports and link your plan to it.',
      evidence: 'Only claim results your notes and papers actually show.',
    },
  },
  es: {
    greet: {
      gov: 'Buenos días. Soy la oficial Valcarcel, de la oficina de becas del Fondo de Ciencia de este continente. Describa la investigación que desea realizar.',
      trust: '¡Bienvenida, bienvenido! Soy el Dr. Hale. En la Fundación Helix nos encanta la genética. ¿Qué quiere estudiar?',
      frontier: 'Capitana Okoro. La Sociedad de Exploradores financia expediciones audaces. ¿Adónde va y por qué?',
    },
    ack: {
      species: (n) => `${n}, anotado.`,
      behaviour: (b) => `Estudiar su ${b}: entendido.`,
      hypothesis: 'Una hipótesis clara, bien.',
      method: 'Su método va tomando forma.',
      control: 'Cambiar una sola cosa a la vez es sensato.',
      falsify: 'Me gusta que busque casos en que podría estar equivocado.',
      sample: (n) => `Una muestra de ${n}, anotado.`,
      needs: 'Entiendo lo que necesita.',
      fit: 'Eso encaja con nuestra misión.',
    },
    record: {
      none: 'Según nuestros registros, todavía no ha encontrado esa especie.',
      notes: (sp, n) => `Nuestros registros muestran ${n} ${n === 1 ? 'observación suya' : 'observaciones suyas'} sobre ${sp}.`,
      published: 'Nuestros registros no muestran ningún paper publicado sobre eso. Le pido precisión.',
      sequenced: 'Nuestros registros no muestran ADN secuenciado de esa especie. Le pido precisión.',
    },
    ask: {
      species: '¿Qué especie exactamente? Nombre una que ya haya encontrado.',
      behaviour: '¿Qué comportamiento estudiará: alimentación, cortejo, caza o conteo, hábitat o floración?',
      hypothesis: '¿Cuál es su hipótesis? Pruebe: "Creo que ... cuando ...".',
      method: '¿Cómo la pondrá a prueba? ¿Qué observará o cambiará?',
      control: '¿Cómo se asegurará de cambiar una sola cosa entre pruebas?',
      falsify: '¿Qué resultado mostraría que su idea está equivocada?',
      sample: '¿Cuántos individuos estudiará y por qué esa cantidad?',
      reason: '¿Por qué ese tamaño de muestra? ¿Los verá en distintos encuentros?',
      needs: '¿Para qué necesita exactamente nuestro apoyo?',
      fit: {
        gov: '¿Cómo hace avanzar esto la ciencia básica?',
        trust: '¿Dónde entran el ADN, los cromosomas o los parientes en su plan?',
        frontier: '¿Adónde viajará y qué especies o generaciones nuevas espera encontrar?',
      },
    },
    closing: { yes: 'Felicitaciones. Use bien el apoyo y vuelva con resultados.', no: 'Gracias. Mejore el plan y postule de nuevo más adelante.' },
    strengths: {
      question: 'Hipótesis clara y comprobable.', method: 'Método sólido, con control de variables.', sample: 'Tamaño de muestra adecuado.',
      feasibility: 'Plan realista y necesidades claras.', fit: 'Encaja bien con nuestra misión.', evidence: 'Honestidad sobre su registro.',
    },
    improve: {
      question: 'Formule una hipótesis comprobable sobre un comportamiento de una especie.',
      method: 'Explique cómo la pondrá a prueba: cambie una variable a la vez y busque resultados que podrían refutarla.',
      sample: 'Planifique un tamaño de muestra (n=8 o más) con varios individuos y encuentros, y justifíquelo.',
      feasibility: 'Diga exactamente qué necesita (hisopos, cebo, pasajes) y para qué especie que ya conozca.',
      fit: 'Lea qué apoya este financiador y conecte su plan con eso.',
      evidence: 'Afirme solo resultados que sus notas y papers realmente muestran.',
    },
  },
};

const BEH_NAMES = {
  en: { feed: 'feeding', court: 'courtship', hunt: 'hunting or counting', habitat: 'habitat', factors: 'several causes', balance: 'comparing two sides', repeat: 'a repeating pattern', circuit: 'circuits', cross: 'inheritance', shift: 'equilibrium', chance: 'chance', chirp: 'insect activity', strata: 'rock layers', glow: 'deep-sea light', dose: 'medicine doses', outbreak: 'outbreaks', growth: 'microbial growth', grow: 'plant growth limits', milk: 'human biology and culture', cell: 'digital life (cellular automata)' },
  es: { feed: 'alimentación', court: 'cortejo', hunt: 'caza o conteo', habitat: 'hábitat', factors: 'varias causas', balance: 'comparar dos lados', repeat: 'un patrón que se repite', circuit: 'circuitos', cross: 'herencia', shift: 'equilibrio', chance: 'azar', chirp: 'actividad de insectos', strata: 'capas de roca', glow: 'luz en el mar profundo', dose: 'dosis de medicamentos', outbreak: 'brotes', growth: 'crecimiento microbiano', grow: 'límites del crecimiento vegetal', milk: 'biología y cultura humanas', cell: 'vida digital (autómatas celulares)' },
};

function score(f, funder) {
  const s = {};
  s.question = f.hypothesis ? (f.species.length && f.behs.length ? 3 : 2) : f.vague ? 1 : 0;
  s.method = f.test ? 1 + (f.control ? 1 : 0) + (f.falsify ? 1 : 0) : (f.control || f.falsify ? 1 : 0);
  s.sample = f.n >= 8 ? (f.reason ? 3 : 2) : f.n >= 4 ? 2 : f.n >= 2 ? 1 : 0;
  s.feasibility = (f.needs ? 1 : 0) + (f.species.length ? 1 : 0) + (f.words >= 25 ? 1 : 0);
  s.fit = f.fit ? (FIT[funder] ? 3 : 2 + (f.hypothesis && f.test ? 1 : 0)) : 0;
  s.evidence = Math.max(0, 3 - 2 * f.falseClaims.length);
  return s;
}

// Returns { text, decision|null } like the LLM officer endpoint.
export function scriptedOfficer(st, funder, messages) {
  const f = understand(st, funder, messages);
  const T = L[f.es ? 'es' : 'en'];
  const prev = understand(st, funder, messages.slice(0, -1));
  const out = [];

  // acknowledge what is new in this message
  const newSp = f.species.find((sp) => !prev.species.includes(sp));
  if (newSp) {
    out.push(T.ack.species(newSp.name));
    const e = st.journal[newSp.id];
    const n = Object.values(e?.beh || {}).reduce((a, r) => a + r.obs.length, 0);
    if (n) out.push(T.record.notes(newSp.name, n));
  }
  const newBeh = f.behs.find((b) => !prev.behs.includes(b));
  if (newBeh && out.length < 2) out.push(T.ack.behaviour(BEH_NAMES[f.es ? 'es' : 'en'][newBeh]));
  if (f.hypothesis && !prev.hypothesis && out.length < 2) out.push(T.ack.hypothesis);
  else if (f.falsify && !prev.falsify && out.length < 2) out.push(T.ack.falsify);
  else if (f.control && !prev.control && out.length < 2) out.push(T.ack.control);
  else if (f.n && f.n !== prev.n && out.length < 2) out.push(T.ack.sample(f.n));
  else if (f.needs && !prev.needs && out.length < 2) out.push(T.ack.needs);
  for (const c of f.falseClaims) if (!prev.falseClaims.includes(c)) out.unshift(T.record[c]);

  // what is still missing, in interview order
  const missing = [];
  if (!f.species.length) missing.push(T.ask.species);
  if (!f.behs.length) missing.push(T.ask.behaviour);
  if (!f.hypothesis) missing.push(T.ask.hypothesis);
  if (!f.test) missing.push(T.ask.method);
  else if (!f.control) missing.push(T.ask.control);
  else if (!f.falsify) missing.push(T.ask.falsify);
  if (!f.n) missing.push(T.ask.sample);
  else if (f.n >= 4 && !f.reason) missing.push(T.ask.reason);
  if (!f.needs) missing.push(T.ask.needs);
  if (!f.fit) missing.push(T.ask.fit[funder]);

  // don't ask the same thing more than twice
  const asked = messages.filter((m) => m.role === 'assistant').map((m) => String(m.content));
  const fresh = missing.filter((q) => asked.filter((a) => a.includes(q)).length < 2);
  missing.length = 0;
  missing.push(...fresh);
  const finished = !missing.length || f.turns >= 6 || (f.turns >= 3 && RX.done.test(f.last.trim()));
  if (!finished) {
    out.push(missing[0]);
    return { text: out.join(' '), decision: null };
  }
  const s = score(f, funder);
  const total = Object.values(s).reduce((a, b) => a + b, 0);
  const funded = total >= 10 && s.evidence >= 1;
  const award = !funded ? 'none' : total >= 16 ? 'large' : total >= 13 ? 'standard' : 'small';
  const keys = Object.keys(s);
  return {
    text: out.join(' '),
    decision: {
      scores: s, funded, award, claimed: !!f.claimed,
      strengths: keys.filter((k) => s[k] >= 2).slice(0, 3).map((k) => T.strengths[k]),
      improvements: keys.filter((k) => s[k] < 3).sort((a, b) => s[a] - s[b]).slice(0, 3).map((k) => T.improve[k]),
      closing: funded ? T.closing.yes : T.closing.no,
    },
  };
}

export function officerGreeting(funder, es) { return L[es ? 'es' : 'en'].greet[funder]; }
export { BEHAVIOURS };
