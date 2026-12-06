// React + htm bog'lami: JSX o'rniga  html`<div>...</div>`  yoziladi.
import { createElement, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import htm from "htm";

export const html = htm.bind(createElement);
export { Fragment, useCallback, useEffect, useMemo, useRef, useState };