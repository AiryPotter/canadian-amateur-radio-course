// Edition configuration for the Open Source Canadian Amateur's Radio Operator
// Guild build of the trainer.
//
// The upstream codebase (Tartanleaf Ham Exam Trainer, MIT) carries five
// question banks and an English/French interface. This edition ships the
// Canadian Basic Qualification only, in English. The other banks stay in the
// codebase (upstream tests and the data pipeline use them) but the app never
// offers them: src/main.ts hands APP_BANKS to <exam-shell> and locks the
// interface language.

import { BANKS, type BankDefinition, type ExamBankId } from './exam-banks.js';

export const APP_IDENTITY = {
  /** Full product name (brand bar, manifest, page title). */
  name: 'Canadian Amateur Radio Course',
  /** The project's banner. */
  guild: "Open Source Canadian Amateur's Radio Operator Guild",
  /** Short name for home-screen icons. */
  shortName: 'Ham Course CA',
  repoUrl: 'https://github.com/AiryPotter/canadian-amateur-radio-course',
  upstreamName: 'Tartanleaf Ham Exam Trainer',
  upstreamUrl: 'https://github.com/gregweir/HamExamTrainer',
} as const;

/** The banks this edition ships, in chooser order. */
export const APP_BANK_IDS: readonly ExamBankId[] = ['ca-basic'];

/** Interface language for this edition. */
export const APP_LANGUAGE = 'en' as const;

export const APP_BANKS: BankDefinition[] = APP_BANK_IDS.map(id => {
  const bank = BANKS.find(b => b.id === id);
  if (!bank) throw new Error(`app-config: bank "${id}" is not in the registry`);
  return bank;
});

/**
 * Attribution the ISED reproduction terms require wherever the bank text is
 * shown: the complete title of the work, the author organization, and a
 * statement that this is a copy made without Government of Canada
 * affiliation or endorsement. See LEGAL_AND_LICENSING.md.
 */
export const ISED_ATTRIBUTION = {
  workTitle: 'Basic Qualification Question Bank for Amateur Radio Operator Certificate Examinations',
  author: 'Innovation, Science and Economic Development Canada (ISED)',
  sourceUrl: 'https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator',
  notAffiliated:
    'The questions are a copy of an official work published by the Government of Canada. ' +
    'This copy has not been produced in affiliation with, or with the endorsement of, the Government of Canada.',
} as const;
