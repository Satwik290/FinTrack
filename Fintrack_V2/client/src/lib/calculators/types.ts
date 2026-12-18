export type Kind = 'money' | 'percent' | 'years' | 'months' | 'number';

export interface InputDef {
  key: string;
  label: string;
  kind: Kind;
  default: number;
  min: number;
  max: number;
  step?: number;
  help?: string;
}

export type Values = Record<string, number>;

export interface Row {
  label: string;
  value: number;
  kind: Kind;
}

export interface Result {
  headline?: Row;
  rows: Row[];
  series?: { x: number; [k: string]: number }[];
  seriesKeys?: string[];
  /** When set, there is no result; show this message. */
  message?: string;
}

export interface PrefillData {
  liabilities: { name: string; balance: number; ratePct: number; emi?: number }[];
  netWorth?: number;
  totalAssets?: number;
  totalLiabilities?: number;
  monthlySpend?: number;
  goals: { title: string; target: number; current: number; deadline: string }[];
  mfSipMonthly?: number;
}

export interface Calculator {
  slug: string;
  title: string;
  shortDescription: string;
  inputs: InputDef[];
  compute(v: Values): Result;
  seo: {
    pageTitle: string;
    metaDescription: string;
    intro: string;
    howItWorks: string;
    faq: { q: string; a: string }[];
    related: string[];
  };
  prefill?(d: PrefillData): Partial<Values>;
  goal?(v: Values, r: Result): { title: string; target: number; deadline: string };
}
