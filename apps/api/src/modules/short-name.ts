import type { Stock } from "../providers/contract";

/*
 * Exchanges list a stock under its legal name: "Palantir Technologies Inc. Class A Common
 * Stock". People know it as Palantir Technologies. A rule gets there for most; the table is for
 * names that are known otherwise or written in capitals, and for funds.
 */
const NAMES = new Map([
  ["ABBV", "AbbVie"],
  ["AGG", "iShares Core US Bonds"],
  ["BLK", "BlackRock"],
  ["BND", "Vanguard Total Bond Market"],
  ["BNDX", "Vanguard International Bonds"],
  ["BRK.B", "Berkshire Hathaway"],
  ["DIA", "SPDR Dow Jones"],
  ["EMB", "iShares Emerging Market Bonds"],
  ["GRVY", "Gravity"],
  ["HYG", "iShares High Yield Bonds"],
  ["IEF", "iShares 7-10 Year Treasury"],
  ["IWM", "iShares Russell 2000"],
  ["LQD", "iShares Corporate Bonds"],
  ["MUB", "iShares Municipal Bonds"],
  ["QQQ", "Invesco Nasdaq 100"],
  ["SCHD", "Schwab US Dividend"],
  ["SCHW", "Charles Schwab"],
  ["SGOV", "iShares 0-3 Month Treasury"],
  ["SHY", "iShares 1-3 Year Treasury"],
  ["SPCX", "SpaceX"],
  ["TIP", "iShares Inflation-Linked"],
  ["TLT", "iShares 20+ Year Treasury"],
  ["TSM", "TSMC"],
  ["TTWO", "Take-Two Interactive"],
  ["UNH", "UnitedHealth Group"],
  ["V", "Visa"],
  ["VEA", "Vanguard Developed Markets"],
  ["VOO", "Vanguard S&P 500"],
  ["VT", "Vanguard Total World"],
  ["VTI", "Vanguard Total US Market"],
  ["VTV", "Vanguard Value"],
  ["VUG", "Vanguard Growth"],
  ["VWO", "Vanguard Emerging Markets"],
  ["VXUS", "Vanguard International"],
]);

/** Not a plain share: without the rest of its name, it would pass for the stock itself. */
const OTHER_SECURITY = /\b(?:Notes?|Preferred|Rights?|Units?|Warrants?)\b/iu;

/** The kind of share, up to the end of the name. */
const SHARE =
  /[\s,]+(?:(?:Class|Series) [A-Z]\b.*|(?:Common|Ordinary|Capital) (?:Stock|Shares?)\b.*|American Deposit[ao]ry Shares?\b.*|New York Registry Shares\b.*|AD[RS]s?)$/iu;

/**
 * The legal form of the company, or several in a row: "& Co., Inc." In "Deere & Company" the last
 * word is part of the name.
 */
const LEGAL_FORM =
  /(?:(?<!&)[\s,]+(?:Public Limited Company|Inc|Incorporated|Corp|Corporation|Company|(?:& )?Co|Ltd|Limited|PLC|N\.?V|PBC|S\.?A)\.?)+$/iu;

export const isOtherSecurity = (name: string) => OTHER_SECURITY.test(name);

const INCORPORATED = /[\s,]+Inc\.?$/iu;

export const shortName = ({ name, symbol }: Stock) => {
  const known = NAMES.get(symbol);
  if (known !== undefined) {
    return known;
  }
  if (isOtherSecurity(name)) {
    return name;
  }
  const company = name.replace(SHARE, "");
  // "The Walt Disney Company" is whole, and "The Walt Disney" is not.
  return company.replace(
    company.startsWith("The ") ? INCORPORATED : LEGAL_FORM,
    ""
  );
};
