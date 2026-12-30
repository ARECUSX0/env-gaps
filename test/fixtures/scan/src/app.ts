const a = process.env.DOT_KEY;
const b = process.env["DOUBLE_KEY"] + process.env['SINGLE_KEY'];
const c = process.env.DOT_KEY || process.env.DOT_KEY;
const mode = process.env.NODE_ENV;
const d = process.env[name];
const {
  FIRST, // a comment
  SECOND: renamed,
  THIRD = "x,y",
  ...rest
} = process.env;
const { length } = process.env.OTHER_KEY;
