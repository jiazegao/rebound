import { describe, expect, it } from 'vitest';
import { isBaseSequence, judgeAnswer, type JudgeInput } from './judge';
import { isNumeric, parseIntegerList, parseNumber } from './numbers';
import { normalizeText, samePluralWord, toPlain } from './normalize';

const sa = (answer: string, extra: Partial<JudgeInput> = {}): JudgeInput => ({
  format: 'short_answer',
  stem: extra.stem ?? 'What is it?',
  answer,
  accept: extra.accept ?? [],
  reject: extra.reject ?? [],
});

const mc: JudgeInput = {
  format: 'multiple_choice',
  stem: 'An aqueous solution in which the concentration of OH– ions is greater than that of H+ ions is:',
  choices: { W: 'basic', X: 'acidic', Y: 'neutral', Z: 'in equilibrium' },
  answerLetter: 'W',
  answer: 'BASIC',
  accept: [],
  reject: [],
};

const verdict = (q: JudgeInput, response: string) => judgeAnswer(q, response).verdict;

describe('multiple choice (Rule 3-7)', () => {
  it.each(['W', 'w', 'W)', '(W)', 'basic', 'Basic', 'W basic', 'W) basic', 'w. Basic'])('accepts %s', (r) => {
    expect(verdict(mc, r)).toBe('correct');
  });
  it.each(['X', 'acidic', 'in equilibrium', 'X basic'])('rejects %s', (r) => {
    expect(verdict(mc, r)).toBe('incorrect');
  });
  it('requires both parts to be right when a letter and text are given', () => {
    const result = judgeAnswer(mc, 'W acidic');
    expect(result.verdict).toBe('incorrect');
    expect(result.reason).toMatch(/both must be right/);
  });
  it('flags a misspelled choice for review instead of guessing', () => {
    expect(verdict(mc, 'bassic')).toBe('review');
  });
  it('reads choice text that starts with a letter-like word as text', () => {
    const q: JudgeInput = { ...mc, choices: { W: 'X-rays', X: 'gamma rays', Y: 'radio waves', Z: 'microwaves' }, answerLetter: 'W', answer: 'X-RAYS' };
    expect(verdict(q, 'X-rays')).toBe('correct');
    expect(verdict(q, 'X')).toBe('incorrect');
  });
  it('treats an empty answer as incorrect', () => {
    expect(verdict(mc, '   ')).toBe('incorrect');
  });
});

describe('short answer text', () => {
  it('ignores case, articles, hyphens and plural/singular differences', () => {
    expect(verdict(sa('PHENOTYPE'), 'the phenotype')).toBe('correct');
    expect(verdict(sa('PHENOTYPE'), 'Phenotypes')).toBe('correct');
    expect(verdict(sa('HELPER T CELLS'), 'helper t cell')).toBe('correct');
    expect(verdict(sa('SEMICIRCULAR CANALS'), 'semi-circular canals')).toBe('correct');
    expect(verdict(sa('MITOCHONDRIA'), 'mitochondrion')).toBe('correct');
    expect(verdict(sa('NUCLEUS'), 'nuclei')).toBe('correct');
  });
  it('uses ACCEPT and DO NOT ACCEPT lists', () => {
    expect(verdict(sa('BACTERIOPHAGE', { accept: ['PHAGE'] }), 'phage')).toBe('correct');
    expect(verdict(sa('SEMICIRCULAR CANALS', { accept: ['SEMICIRCULAR DUCTS'] }), 'semicircular duct')).toBe('correct');
    const r = judgeAnswer(sa('MITOCHONDRIA', { reject: ['ORGANELLE'] }), 'organelle');
    expect(r.verdict).toBe('incorrect');
    expect(r.reason).toMatch(/not accepted/);
  });
  it('reads ACCEPT clauses left inside the answer text', () => {
    const q = sa('NITRATE (ACCEPT: NO3-) (DO NOT ACCEPT: NITRITE)');
    expect(verdict(q, 'nitrate')).toBe('correct');
    expect(verdict(q, 'NO3-')).toBe('correct');
    expect(verdict(q, 'nitrite')).toBe('incorrect');
  });
  it('treats parenthesised words as optional', () => {
    const q = sa('(CHARLES) DARWIN', { stem: 'Who proposed the theory of natural selection?' });
    expect(verdict(q, 'Darwin')).toBe('correct');
    expect(verdict(q, 'Charles Darwin')).toBe('correct');
  });
  it('accepts a last name alone, but a wrong first name is wrong (Rule A-2 i)', () => {
    const q = sa('ALBERT EINSTEIN', { stem: 'What physicist proposed the photon?' });
    expect(verdict(q, 'Einstein')).toBe('correct');
    expect(verdict(q, 'Alfred Einstein')).toBe('incorrect');
  });
  it('accepts simple formulas for names and the reverse (Rule A-2 c)', () => {
    expect(verdict(sa('CARBON DIOXIDE'), 'CO2')).toBe('correct');
    expect(verdict(sa('CARBON DIOXIDE'), 'CO₂')).toBe('correct');
    expect(verdict(sa('H2O'), 'water')).toBe('correct');
  });
  it('never treats a different real term as a misspelling', () => {
    expect(verdict(sa('HYPERTONIC'), 'hypotonic')).toBe('incorrect');
    expect(verdict(sa('ETHENE'), 'ethane')).toBe('incorrect');
    expect(verdict(sa('SULFATE'), 'sulfite')).toBe('incorrect');
    expect(verdict(sa('AFFERENT'), 'efferent')).toBe('incorrect');
    expect(verdict(sa('FERROUS'), 'ferric')).toBe('incorrect');
  });
  it('sends small spelling slips to review', () => {
    expect(verdict(sa('PHAGOCYTOSIS'), 'phagocytosys')).toBe('review');
    expect(verdict(sa('PHENOTYPE'), 'genotype')).toBe('incorrect');
  });
  it('turns small number words into digits', () => {
    expect(verdict(sa('4'), 'four')).toBe('correct');
  });
});

describe('numbers (Rule A-2 a)', () => {
  const q = sa('AT x = -5/4 (ALSO ACCEPT x = -1.25 OR -1¼)');
  it.each(['-5/4', 'x = -5/4', '-1.25', '-1 1/4', '-1¼'])('accepts %s for -5/4', (r) => {
    expect(verdict(q, r)).toBe('correct');
  });
  it('rejects unsimplified fractions', () => {
    expect(verdict(q, '-10/8')).toBe('incorrect');
    expect(verdict(sa('1/2'), '2/4')).toBe('incorrect');
  });
  it('sends an equal value in a different form to review', () => {
    expect(verdict(sa('1/2'), '0.5')).toBe('review');
    expect(verdict(sa('9π'), '28.274333882308138')).toBe('review');
  });
  it('handles π and radicals, including simplest radical form', () => {
    expect(verdict(sa('9π'), '9pi')).toBe('correct');
    expect(verdict(sa('9π'), '9 π')).toBe('correct');
    expect(verdict(sa('2√2'), '2 sqrt 2')).toBe('correct');
    expect(verdict(sa('2√2'), '2√2')).toBe('correct');
    expect(verdict(sa('2√2'), '√8')).toBe('incorrect');
    expect(verdict(sa('√2/2'), '1/√2')).toBe('incorrect');
    expect(verdict(sa('2√2'), '2.83')).toBe('incorrect');
  });
  it('checks units only when they are given (Rule A-2 h)', () => {
    const v = sa('25 METERS PER SECOND');
    expect(verdict(v, '25')).toBe('correct');
    expect(verdict(v, '25 m/s')).toBe('correct');
    expect(verdict(v, '25 meters per second')).toBe('correct');
    expect(verdict(v, '25 km/h')).toBe('incorrect');
    expect(verdict(sa('144'), '144 grams')).toBe('correct');
  });
  it('does not take a number with a thousands separator for a list', () => {
    for (const said of ['100, 0', '0, 100', '100 and 0']) expect(verdict(sa('100,000'), said), said).toBe('incorrect');
    for (const said of ['100,000', '100000']) expect(verdict(sa('100,000'), said), said).toBe('correct');
    expect(verdict(sa('100, 200'), '100,200')).toBe('correct');
  });
  it('reads thousands separators and integers', () => {
    expect(verdict(sa('5,300'), '5300')).toBe('correct');
    expect(verdict(sa('144'), '145')).toBe('incorrect');
  });
});

describe('lists', () => {
  it('compares rankings in order', () => {
    const q = sa('1, 3, 2', { stem: 'Rank the following three elements in order of increasing electronegativity: 1) Silicon; 2) Nitrogen; 3) Phosphorus.' });
    expect(verdict(q, '1, 3, 2')).toBe('correct');
    expect(verdict(q, '1 3 2')).toBe('correct');
    expect(verdict(q, '2, 3, 1')).toBe('incorrect');
  });
  it('compares "identify all" answers as sets', () => {
    const q = sa('1 AND 3', { stem: 'Identify all of the following that are noble gases: 1) neon; 2) nitrogen; 3) argon.' });
    expect(verdict(q, '3, 1')).toBe('correct');
    expect(verdict(q, '1')).toBe('incorrect');
  });
  it('takes a list however it is separated', () => {
    for (const key of ['1, 2, 4', '1, 2, AND 4', '1; 2; 4', '1, 2 AND 4'])
      for (const said of ['1, 2, 4', '1 2 4', '1,2,4', '1, 2, and 4', '1, 2 and 4', '1 and 2 and 4', '1; 2; 4', '1 & 2 & 4']) expect(verdict(sa(key), said), `${key}: ${said}`).toBe('correct');
    for (const key of ['KEROSENE, WOOD, NATURAL GAS, COAL', 'KEROSENE, WOOD, NATURAL GAS, AND COAL', 'KEROSENE; WOOD; NATURAL GAS; COAL']) {
      for (const said of ['kerosene, wood, natural gas, coal', 'kerosene, wood, natural gas and coal', 'kerosene; wood; natural gas; and coal']) expect(verdict(sa(key), said), `${key}: ${said}`).toBe('correct');
      expect(verdict(sa(key, { stem: 'Rank the four from least to most.' }), 'wood, kerosene, natural gas, coal'), key).toBe('incorrect');
      expect(judgeAnswer(sa(key.replace('KEROSENE, ', '')), 'wood and coal').verdict).toBe('incorrect');
    }
    expect(judgeAnswer(sa('GOATS, CAMELS, AND BISON'), 'goats').reason).toMatch(/3 parts/);
  });
  it('leaves the order free where the question asks for all', () => {
    expect(verdict(sa('HELIUM, NEON, AND ARGON', { stem: 'Name all noble gases lighter than krypton.' }), 'argon, neon, helium')).toBe('correct');
    expect(verdict(sa('-1/2, 3', { stem: 'Find all values of c for which f is continuous.' }), '3 and -1/2')).toBe('correct');
    expect(verdict(sa('2 AND 7', { stem: 'What are the smallest and largest prime numbers less than 10?' }), '7 and 2')).toBe('incorrect');
    const points = sa('(1, 2) AND (3, 4)', { stem: 'Find all points where the two curves meet.' });
    for (const said of ['(1, 2), (3, 4)', '(3, 4) and (1, 2)']) expect(verdict(points, said), said).toBe('correct');
    for (const said of ['(2, 1), (3, 4)', '(1, 4) and (3, 2)', '(1, 2)', '2, 1, 4, 3', '2, 1 and 3, 4']) expect(verdict(points, said), said).toBe('incorrect');
    const labelled = sa('x = 1; y = 2', { stem: 'Give all values that solve the system.' });
    for (const said of ['x = 1, y = 2', 'y = 2, x = 1']) expect(verdict(labelled, said), said).toBe('correct');
    expect(verdict(labelled, 'x = 2, y = 1')).toBe('incorrect');
    const line = sa('x = 1 + 2t, y = t, z = -1 + 4t');
    expect(verdict(line, 'x = 1 + 2t, y = t, and z = -1 + 4t')).toBe('correct');
    for (const said of ['x = 3t, y = t, z = 3t', 'x = 1 + 2t, y = t, x = 1 + 2t']) expect(verdict(line, said), said).toBe('incorrect');
    expect(verdict(sa('MERCURY; VENUS', { stem: 'Name all planets inside Earth’s orbit from the one closest to the Sun to the one farthest from it.' }), 'venus, mercury')).toBe('incorrect');
  });
});

describe('the order of several answers (Rule A-2 e)', () => {
  const swapped = (answer: string, stem: string, extra: Partial<JudgeInput> = {}) => verdict(sa(answer, { stem, ...extra }), answer.split(/; |, | AND /).reverse().join(', '));
  it('is free where the question asks for so many things of a kind', () => {
    for (const stem of [
      'What two gases make up most of the air?', 'What are the 2 most common gases in the air?', 'Name the two gases that make up most of the air.', 'The air consists mostly of which two gases?',
      'What are the names of the two gases that make up most of the air?', 'Besides argon, what other two gases does the air hold?', 'Which 2 of the following 3 gases make up most of the air: argon; nitrogen; oxygen',
    ])
      expect(swapped('NITROGEN AND OXYGEN', stem), stem).toBe('correct');
  });
  it('is free for the solutions of an equation', () => {
    for (const stem of ['Solve the following equation for x: x² + 4x – 21 = 0', 'What are the roots of x² + 4x – 21?', 'What are the x-intercepts of y = x² + 4x – 21?', 'If (x + 2)² = 25, what are the possible values of x?', 'Find every value of x for which x² + 4x = 21.'])
      for (const answer of ['3 AND -7', '3, -7', '3; -7']) expect(swapped(answer, stem), stem).toBe('correct');
    expect(swapped('(1, 2) AND (3, 4)'.replace(/, /g, ','), 'What are the points of intersection of the two curves?')).toBe('correct');
  });
  it('counts where the question sets one', () => {
    for (const stem of ['From the FIRST to the LAST, what are the two stages?', 'What are the two layers from INNERMOST to OUTERMOST?', 'Name the two planets from the one closest to the Sun to the one farthest from it.'])
      expect(swapped('CORE; CRUST', stem), stem).toBe('incorrect');
    expect(swapped('DECIDUOUS, CONIFEROUS', 'What are the names of the two groups of trees: those that lose their leaves and those with cones?')).toBe('review');
    for (const stem of [
      'What are the smallest and largest prime numbers less than 10?', 'What two gases come first and second by volume, respectively?', 'Arrange the two gases from least to most common.',
      'How many electrons does each of the two atoms have?', 'Solve the following system for x and y: x + y = 9, x – y = –5',
    ])
      expect(swapped('2 AND 7', stem), stem).toBe('incorrect');
    expect(verdict({ ...sa('ZINC AND COPPER', { stem: 'What two metals does it hold?' }), answerRaw: 'ZINC AND COPPER (IN THAT ORDER)' }, 'copper, zinc')).toBe('incorrect');
    expect(swapped('SLOPE = 2; Y-INTERCEPT = 5', 'Find the slope and y-intercept.')).toBe('correct');
    expect(verdict(sa('SLOPE = 2; Y-INTERCEPT = 5', { stem: 'Find the slope and y-intercept.' }), '5, 2')).toBe('incorrect');
  });
  it('is not brought up where it does not count', () => {
    const factors = sa('2, 5, AND 11', { stem: 'What are the distinct prime factors of 110?' });
    expect(judgeAnswer(factors, '2 and 5')).toMatchObject({ verdict: 'incorrect', reason: 'Not the right list: give all of the right answers, and no others.' });
    expect(judgeAnswer(sa('IRON; NICKEL', { stem: 'What two metals make up most of the core?' }), 'iron').reason).toBe('This answer has 2 parts (any order).');
    expect(judgeAnswer(sa('IRON; NICKEL', { stem: 'What are the lighter and heavier metal of the core, respectively?' }), 'iron').reason).toBe('This answer has 2 parts, given in the order the question asks.');
    expect(judgeAnswer(sa('1, 3, 2', { stem: 'Rank the three from least to most: 1) A; 2) B; 3) C.' }), '3, 1, 2').reason).toMatch(/Order matters/);
  });
  it('is the player’s call where the question leaves it open', () => {
    for (const [answer, stem] of [['METER AND SECOND', 'What are the SI units for length and time?'], ['MERCURY; VENUS', 'What planets pass between the Earth and the Sun?'], ['7, 9', 'The sum of two numbers is 16 and their difference is 2. What are the numbers?']] as const) {
      expect(swapped(answer, stem), stem).toBe('review');
      expect(verdict(sa(answer, { stem }), answer), stem).toBe('correct');
    }
    expect(verdict(sa('MERCURY; VENUS', { stem: 'What planets pass between the Earth and the Sun?' }), 'venus, mars')).toBe('incorrect');
  });
  it('does not matter to someone who says which is which', () => {
    const atom = sa('9 PROTONS, 10 NEUTRONS', { stem: 'How many protons and neutrons are in the nucleus?' });
    expect(verdict(atom, '10 neutrons and 9 protons')).toBe('correct');
    for (const said of ['10 protons and 9 neutrons', '10, 9']) expect(verdict(atom, said), said).toBe('incorrect');
    const counts = sa('PROTONS: 11; NEUTRONS: 12; ELECTRONS: 11', { stem: 'Identify the number of protons, neutrons, and electrons.' });
    for (const said of ['11, 12, 11', '12 neutrons, 11 protons, 11 electrons', 'protons: 11, neutrons: 12, electrons: 11']) expect(verdict(counts, said), said).toBe('correct');
    for (const said of ['12, 11, 11', '11 neutrons, 12 protons, 11 electrons']) expect(verdict(counts, said), said).toBe('incorrect');
  });
  it('takes as many of a longer list as the question wants', () => {
    const q = sa('(ACCEPT TWO) BORON, ALUMINUM, BERYLLIUM', { stem: 'Name two of the elements that are common exceptions to the octet rule.', accept: ['TWO'] });
    for (const said of ['boron, aluminum', 'beryllium and boron', 'boron, aluminum, beryllium']) expect(verdict(q, said), said).toBe('correct');
    for (const said of ['boron', 'two', '2', 'boron, boron', 'boron, carbon']) expect(verdict(q, said), said).toBe('incorrect');
    for (const [answer, stem] of [['Any two of the following: ATLAS, CMS, LHCb', 'List two of the experiments at CERN.'], ['STARS, INTERSTELLAR GAS, DUST', 'Infrared light comes from three sources. Name two of them.'], ['(ANY TWO) THYMINE, URACIL, OR CYTOSINE', 'What are two pyrimidines?']] as const) {
      const parts = answer.replace(/^.*?(?:: |\) )/, '').replace(/OR /, '').toLowerCase().split(', ');
      expect(verdict(sa(answer, { stem }), `${parts[2]}, ${parts[0]}`), answer).toBe('correct');
      expect(verdict(sa(answer, { stem }), parts[0]!), answer).toBe('incorrect');
    }
  });
});

describe('answers that only look like "any so many of"', () => {
  it('takes "(ACCEPT 4.87)" and "(ACCEPT 4)" for other answers', () => {
    const q = { ...sa('5', { stem: 'How many are there, to the nearest one?', accept: ['4.87'] }), answerRaw: '5 (ACCEPT 4.87)' };
    for (const said of ['5', '4.87']) expect(verdict(q, said), said).toBe('correct');
    const r = { ...sa('5', { accept: ['4'] }), answerRaw: '5 (ACCEPT 4)' };
    for (const said of ['5', '4', 'four']) expect(verdict(r, said), said).toBe('correct');
  });
});

describe('both signs', () => {
  it('wants both for ±, however they are typed', () => {
    for (const key of ['±7', '7 AND -7', '7, –7']) {
      const q = sa(key, { stem: 'Solve for x: x² = 49' });
      for (const said of ['±7', '+/-7', '+-7', '+ / - 7', 'plus or minus 7', 'positive or negative 7', '7 and -7', '-7, 7', 'x = ±7', '7, negative 7']) expect(verdict(q, said), `${key}: ${said}`).toBe('correct');
      for (const said of ['7', '-7', '±8', '7 and 7', '49']) expect(verdict(q, said), `${key}: ${said}`).toBe('incorrect');
    }
    expect(judgeAnswer(sa('±7'), '7').reason).toMatch(/one of the two/);
    for (const said of ['4', '-4', '±4']) expect(verdict(sa('4 OR –4', { accept: ['x = ±4'] }), said), said).toBe('correct');
    expect(verdict(sa('7', { stem: 'What is the positive root of 49?' }), '±7')).toBe('incorrect');
  });
  it('reads it inside an expression', () => {
    const q = sa('−4 ± 2√5');
    for (const said of ['-4 +/- 2√5', '-4 + 2√5 and -4 - 2√5', '-4 - 2sqrt5, -4 + 2sqrt5']) expect(verdict(q, said), said).toBe('correct');
    for (const said of ['-4 2√5', '-4 + 2√5', '4 ± 2√5']) expect(verdict(q, said), said).toBe('incorrect');
    for (const said of ['5 + 3i, 5 - 3i', '5 +/- 3i']) expect(verdict(sa('5 ± 3i'), said), said).toBe('correct');
    for (const said of ['(5+√33)/4 and (5-√33)/4', '(5 ± √33)/4']) expect(verdict(sa('(5 + √33)/4 AND (5 − √33)/4', { accept: ['(5 ± √33)/4'] }), said), said).toBe('correct');
  });
});

describe('sums with a letter in them', () => {
  it('is not one number', () => {
    for (const [key, wrong] of [['13 + 8i', '21i'], ['2 – 2i', '0'], ['1 + 2t', '3t'], ['-1 + 4t', '1 + 2t'], ['5 + 2x²', '7x²'], ['3x + 4', '3x + 5'], ['3x+4', '3x+5']] as const) {
      expect(verdict(sa(key), key), key).toBe('correct');
      expect(verdict(sa(key), wrong), `${key}: ${wrong}`).toBe('incorrect');
    }
  });
  it('compares both parts of a complex number (Rule A-2 a vi)', () => {
    for (const said of ['8 + √2i', '8+sqrt(2) i', '8 + √2 i']) expect(verdict(sa('8 + √2 i'), said), said).toBe('correct');
    expect(verdict(sa('2/5 + (9/5)i'), '0.4 + 1.8i')).toBe('correct');
    for (const said of ['7i', '0 + 7i']) expect(verdict(sa('0 + 7i'), said), said).toBe('correct');
    for (const said of ['256', '256 + 0i']) expect(verdict(sa('256 + 0i'), said), said).toBe('correct');
    for (const said of ['8 - √2 i', '√2 + 8i', '-8 + √2 i']) expect(verdict(sa('8 + √2 i'), said), said).toBe('incorrect');
  });
  it('tells letters from units', () => {
    expect(verdict(sa('4πr²'), '4 pi r^2')).toBe('correct');
    expect(verdict(sa('4πr²'), '4pir^2')).toBe('correct');
    for (const said of ['4πr³', '4πx²']) expect(verdict(sa('4πr²'), said), said).toBe('incorrect');
    expect(verdict(sa('5'), '5i')).toBe('review');
    expect(verdict(sa('2 + √3 METERS'), '2 + √3')).toBe('correct');
    for (const said of ['2 + √3 m', '2 + √3 meters']) expect(verdict(sa('2 + √3 METERS'), said), said).toBe('correct');
    for (const key of ['5 METERS', '5 MOLAR']) expect(verdict(sa(key), '5 m'), key).toBe('correct');
    for (const said of ['5 cm', '5 molar', '5 m/s']) expect(verdict(sa('5 METERS'), said), said).toBe('incorrect');
  });
  it('does not read π into a word', () => {
    for (const [key, said] of [['PITUITARY', 'pineal'], ['PINK', 'pi'], ['PIONEER', 'pioneers of pi'], ['PIA MATER', 'pi']] as const) expect(verdict(sa(key), said), key).toBe('incorrect');
    expect(verdict(sa('2π'), '2 pi')).toBe('correct');
  });
});

describe('lists that are none', () => {
  it('does not take two forms of one number for two answers', () => {
    const q = sa('5.5 AND 6', { stem: 'What are the mean and median, respectively, of 9, 7, 4, 7, 5, 1?', accept: ['5½, 11/2 for mean'] });
    expect(verdict(q, '5.5 and 6')).toBe('correct');
    for (const said of ['5.5, 5.5', '5½, 5½', '11/2 and 5.5']) expect(verdict(q, said), said).toBe('incorrect');
    expect(verdict(sa('ETHANE = GAS, BUTANE = GAS, OCTANE = LIQUID'), 'gas, gas, and liquid')).toBe('correct');
  });
});

describe('questions that list their choices (Rule A-2 f)', () => {
  const gases = (answer: string) => sa(answer, { stem: 'Identify all of the following four elements that are noble gases: 1) Neon [NEE-on]; 2) Nitrogen; 3) Argon; or 4) Krypton.' });
  const each = (q: JudgeInput, want: string, said: string[]) => {
    for (const s of said) expect(verdict(q, s), `${q.answer}: ${s}`).toBe(want);
  };
  it('takes the numbers or the names, in any order', () => {
    for (const key of ['1, 3, AND 4', '1, 3, 4', 'NEON, ARGON, AND KRYPTON', 'ALL BUT 2']) {
      each(gases(key), 'correct', ['1, 3, 4', '4 3 1', '134', 'neon, argon, krypton', 'krypton, argon and neon', '1) neon, 3) argon, 4) krypton', '1, argon, 4', 'all but 2', 'all except nitrogen', 'numbers 1, 3, and 4']);
      each(gases(key), 'incorrect', ['1, 3', '1, 2, 3, 4', 'all', 'none', 'neon and argon', 'neon, argon, nitrogen', '1) argon, 3) neon, 4) krypton', '1, 3, 5', 'all but 3']);
    }
  });
  it('takes "all", "none" and "2 only"', () => {
    for (const key of ['ALL', 'ALL OF THEM', '1, 2, 3, 4']) {
      each(gases(key), 'correct', ['all', 'all of them', 'all four', 'all of the above', '1, 2, 3, and 4', 'neon, nitrogen, argon, krypton']);
      each(gases(key), 'incorrect', ['all three', '1, 2, 3', 'none', 'all but 1']);
    }
    for (const key of ['NONE', 'NONE OF THEM']) {
      each(gases(key), 'correct', ['none', 'none of them', 'none of the above', 'zero', '0']);
      each(gases(key), 'incorrect', ['all', '1', 'neon']);
    }
    each(gases('2'), 'correct', ['2', '2 only', 'only 2', 'just nitrogen', 'nitrogen only', '2) nitrogen']);
    each(gases('2'), 'incorrect', ['1', 'neon', 'all', '1 and 2', '2) neon']);
    each(sa('2', { stem: 'Identify all of the following three values that a quantum number can have: 1) One-half; 2) Zero; 3) Two.' }), 'correct', ['zero', '0', '2']);
  });
  it('compares a ranking in order, by number or name', () => {
    const q = sa('1, 3, 2', { stem: 'Rank the following three elements in order of increasing electronegativity: 1) Silicon; 2) Nitrogen; 3) Phosphorus.' });
    each(q, 'correct', ['1, 3, and 2', '132', 'silicon, phosphorus, nitrogen', 'silicon, 3, 2']);
    each(q, 'incorrect', ['1, 2, 3', 'nitrogen, phosphorus, silicon', 'all', 'silicon and phosphorus']);
    for (const stem of ['Place the following two layers from deepest to shallowest: 1) Gabbro; 2) Lava.', 'By number, put the following two steps in order to describe digestion: 1) Gabbro; 2) Lava.', 'List the correct order of formation: 1) Gabbro; 2) Lava.', 'Which of the following two rocks form FIRST and LAST, respectively: 1) gabbro, or 2) lava?'])
      each(sa('2, 1', { stem }), 'incorrect', ['1, 2', 'gabbro, lava']);
  });
  it('is not misled by other uses of "order"', () => {
    for (const about of ['that are true of first-order reactions', 'that must be zero in order for a body to be at rest', 'that belong to the order Hymenoptera', 'in second order reactions'])
      each(sa('2 AND 3', { stem: `Identify all of the following three things ${about}: 1) Bees; 2) Wasps; 3) Ants.` }), 'correct', ['3, 2', 'ants and wasps']);
  });
  it('needs only enough of a name to tell the choices apart', () => {
    const q = (answer: string) => sa(answer, { stem: 'Identify all of the following four that conduct: 1) Molten sodium chloride; 2) Solid sodium chloride; 3) The copper wire; 4) No change.' });
    each(q('1 AND 3'), 'correct', ['molten and copper', 'copper wire, molten sodium chloride', 'molten, 3']);
    each(q('1'), 'incorrect', ['sodium chloride', 'chloride', 'sodium', 'the']);
    each(q('4'), 'correct', ['no change']);
    each(q('4'), 'incorrect', ['change']);
  });
  it('asks the player about a misspelled name, or a few words of a long choice', () => {
    each(gases('1 AND 4'), 'review', ['neon and kripton', 'krypten, 1']);
    each(gases('1 AND 4'), 'incorrect', ['argon and kripton']);
    const q = sa('2', { stem: 'Identify all of the following two statements that are true: 1) The rate depends only on how much of the nucleophile there is; 2) It goes faster in water than it does in a solvent such as hexane.' });
    each(q, 'review', ['faster in water']);
    each(q, 'incorrect', ['nucleophile']);
  });
  it('reads names that hold a comma or an "and"', () => {
    const q = sa('1 AND 3', { stem: 'Identify all of the following three that matter: 1) Size and shape; 2) 1,4-pentadiene; 3) 1,3-butadiene.' });
    each(q, 'correct', ['size and shape, 1,3-butadiene', '1,3-butadiene and size and shape']);
    each(q, 'incorrect', ['size and shape, 1,4-pentadiene', '1,3-butadiene']);
    each(sa('1, 2, 3', { stem: 'Rank the following three spectral classes in order of increasing temperature: 1) A; 2) B; 3) O.' }), 'correct', ['a, b, o']);
  });
  it('reads the unnumbered lists of DOE’s older sets', () => {
    const q = (answer: string) => sa(answer, { stem: 'Name all of the following 4 plants that have male and female flowers on the same plant: apple tree; tomato; maple tree; pumpkin' });
    each(q('MAPLE TREE; PUMPKIN'), 'correct', ['maple tree, pumpkin', 'pumpkin and maple']);
    each(q('MAPLE TREE; PUMPKIN'), 'incorrect', ['3 and 4', 'maple tree', 'all', 'apple tree, pumpkin']);
    each(q('ALL'), 'correct', ['all', 'apple tree, tomato, maple tree, pumpkin']);
  });
  it('does not take a choice for an answer that is something else', () => {
    each(sa('2', { stem: 'How many of the following three elements are metals: 1) iron; 2) sulfur; 3) copper?' }), 'incorrect', ['sulfur', 'iron and copper']);
    each(sa('BERYLLIUM', { stem: 'What element has the following two characteristics: 1) it hardens alloys; 2) its dust is toxic?' }), 'incorrect', ['1', 'all', 'toxic']);
    each(sa('3', { stem: 'Solve for x: log (2x – 1) = log (x + 2) + log (x – 2), then identify which of the roots is real.' }), 'incorrect', ['1, 2', '2']);
    each(sa('E2 = 1; E1 = 2', { stem: 'Match the reactions E2 and E1 to the following two solvents: 1) aprotic; 2) protic.' }), 'incorrect', ['aprotic', '1', 'protic, aprotic']);
  });
});

describe('multi-part answers (semicolons separate parts, not alternatives)', () => {
  const q = sa('CYTOSINE; THYMINE');
  it('needs every part, in order', () => {
    expect(verdict(q, 'cytosine; thymine')).toBe('correct');
    expect(verdict(q, 'cytosine, thymine')).toBe('correct');
    expect(verdict(q, 'cytosine and thymine')).toBe('correct');
    expect(verdict(sa('CYTOSINE; THYMINE', { stem: 'What are the DNA partners of guanine and adenine, respectively?' }), 'thymine, cytosine')).toBe('incorrect');
    const partial = judgeAnswer(q, 'cytosine');
    expect(partial.verdict).toBe('incorrect');
    expect(partial.reason).toMatch(/2 parts/);
  });
  it('allows any order when the answer line says so', () => {
    const anyOrder = { ...sa('MERCURY; VENUS'), answerRaw: 'MERCURY; VENUS (in any order)' };
    expect(verdict(anyOrder, 'venus and mercury')).toBe('correct');
  });
  it('reads labelled parts', () => {
    const labelled = sa('LARGEST = Rb⁺; SMALLEST = Li⁺', { accept: ['RUBIDIUM AND LITHIUM'] });
    expect(verdict(labelled, 'Rb+, Li+')).toBe('correct');
    expect(verdict(labelled, 'rubidium and lithium')).toBe('correct');
    expect(verdict(labelled, 'Li+, Rb+')).toBe('incorrect');
    expect(verdict(labelled, 'biggest = Rb+, smallest = Li+')).toBe('correct');
    // Rule A-2 e: in any order by saying which is which.
    expect(verdict(labelled, 'smallest = Li+, largest = Rb+')).toBe('correct');
    expect(verdict(labelled, 'smallest = Rb+, largest = Li+')).toBe('incorrect');
    expect(verdict(labelled, 'largest = Rb+, largest = Rb+')).toBe('incorrect');
  });
});

describe('answer-line edge cases from the DOE sets', () => {
  it('matches DO NOT ACCEPT entries exactly, not by plural', () => {
    const q = sa('2 POLAR NUCLEI', { accept: ['POLAR NUCLEI'], reject: ['POLAR NUCLEUS'] });
    expect(verdict(q, 'polar nuclei')).toBe('correct');
    expect(verdict(q, 'polar nucleus')).toBe('incorrect');
  });
  it('ignores a reject entry that contradicts an accepted answer', () => {
    expect(verdict(sa('+4.5', { accept: ['4.5'], reject: ['4.5'] }), '4.5')).toBe('correct');
  });
  it('only applies the last-name rule to questions about people', () => {
    const q = sa('APPARENT MAGNITUDE', { stem: 'What quantity, discovered by comparing stars, measures brightness as seen from Earth?' });
    expect(judgeAnswer(q, 'absolute magnitude').reason).not.toMatch(/first name/);
  });
  it('keeps math in square brackets', () => {
    expect(verdict(sa('[-π/2, π/2]'), '[-π/2, π/2]')).toBe('correct');
  });
  it('tells apart choices that differ only in symbols', () => {
    const q: JudgeInput = {
      ...mc,
      choices: { W: "y' + y = 0", X: "y'' - 2y² - 2 = 0", Y: "y' - xy = 0", Z: "y' - 2y² - 2 = 0" },
      answerLetter: 'Z',
      answer: "y' - 2y² - 2 = 0",
    };
    expect(verdict(q, "y' - 2y² - 2 = 0")).toBe('correct');
  });
});

describe('helpers', () => {
  it('tells numbers from words and algebra', () => {
    for (const yes of ['7', '±7', '13 + 8i', '-2 ± i', '2π', '3 METERS', '−1/3 ± √7/3', '5 × 10⁻³']) expect(isNumeric(yes), yes).toBe(true);
    for (const no of ['PITUITARY', 'pink', 'Pie chart', '1 + x', '2xeˣ + eˣ', 'y = 2x + c', 'PIA MATER']) expect(isNumeric(no), no).toBe(false);
  });
  it('converts typographic characters', () => {
    expect(toPlain('10⁻⁷')).toBe('10^(-7)');
    expect(toPlain('x²')).toBe('x^2');
    expect(toPlain('1¼')).toBe('1 1/4');
    expect(toPlain('−3')).toBe('-3');
  });
  it('normalises text', () => {
    expect(normalizeText('The Cytokines [sigh-toe-kines].')).toBe('cytokines');
  });
  it('knows scientific plurals', () => {
    expect(samePluralWord('bacteria', 'bacterium')).toBe(true);
    expect(samePluralWord('larvae', 'larva')).toBe(true);
    expect(samePluralWord('vertices', 'vertex')).toBe(true);
    expect(samePluralWord('mass', 'ma')).toBe(false);
  });
  it('parses numbers with units and scientific notation', () => {
    expect(parseNumber('3 x 10^8 m/s')).toMatchObject({ value: 3e8, kind: 'scientific', unit: 'm/s' });
    expect(parseNumber('5 eV')).toMatchObject({ value: 5, unit: 'eV' });
    expect(parseNumber('1 and 3')).toBeNull();
    expect(parseIntegerList('2 and 7')).toEqual([2, 7]);
    expect(parseIntegerList('1, 2, and 14')).toEqual([1, 2, 14]);
    for (const no of ['7', '1, and', '1,, 2', 'and 2', '1.5 and 2', '1/2, 3']) expect(parseIntegerList(no), no).toBeNull();
  });
});

describe('base sequences', () => {
  const q = { format: 'short_answer' as const, stem: 'What is the mRNA sequence?', answer: 'GGUCAGAUG', accept: ["5'-GGUCAGAUG-3'"], reject: [] };
  it('accepts the sequence, spaced or with its ends marked', () => {
    expect(judgeAnswer(q, 'GGU CAG AUG').verdict).toBe('correct');
    expect(judgeAnswer(q, "5'-GGUCAGAUG-3'").verdict).toBe('correct');
  });
  it('gives no spelling slack: one different base is wrong', () => {
    expect(judgeAnswer(q, 'GGUCAGAUC').verdict).toBe('incorrect');
    expect(judgeAnswer(q, 'GAUCAGAUG').verdict).toBe('incorrect');
  });
  it('knows a sequence when it sees one', () => {
    expect(isBaseSequence("5′-ATG GCA-3′")).toBe(true);
    expect(isBaseSequence('AUGC')).toBe(true);
    expect(isBaseSequence('ACU')).toBe(false);
    expect(isBaseSequence('CATALASE')).toBe(false);
  });
});
