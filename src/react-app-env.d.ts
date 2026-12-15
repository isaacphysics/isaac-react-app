/// <reference types="node" />
/// <reference types="react" />
/// <reference types="react-dom" />

declare namespace NodeJS {
    interface ProcessEnv {
        NODE_ENV: 'development' | 'production' | 'test';
        PUBLIC_URL: string;
    }
}

declare module '*.bmp' {
    const src: string;
    export default src;
}

declare module '*.gif' {
    const src: string;
    export default src;
}

declare module '*.jpg' {
    const src: string;
    export default src;
}

declare module '*.jpeg' {
    const src: string;
    export default src;
}

declare module '*.png' {
    const src: string;
    export default src;
}

declare module '*.webp' {
    const src: string;
    export default src;
}

declare module '*.svg' {
    import * as React from 'react';

    export const ReactComponent: React.SFC<React.SVGProps<SVGSVGElement>>;

    const src: string;
    export default src;
}

declare module '*.module.css' {
    const classes: { [key: string]: string };
    export default classes;
}

declare module '*.module.scss' {
    const classes: { [key: string]: string };
    export default classes;
}

declare module '*.module.sass' {
    const classes: { [key: string]: string };
    export default classes;
}

// TODO check if correctly versioned types have been added
declare module "bootstrap";
declare module "math-random-seed";
declare module "highlightjs-vba";

// Vite alias to this build's own locale file (en/ada.json or en/sci.json); see src/i18n.ts
declare module "@i18n/en-site" {
    const strings: Record<string, unknown>;
    export default strings;
}

declare let MathJax: any;
declare let ISAAC_SITE: string;
declare let REACT_APP_API_VERSION: string;
declare const ENV_QUIZ_FEATURE_FLAG: boolean;
declare let EDITOR_PREVIEW: boolean;
declare const IS_CYPRESS_COMPONENT_TEST: boolean | undefined;
declare const CROWDIN_IN_CONTEXT: boolean;

declare module "inequality-grammar" {
    export const parseMathsExpression: (exp: string) => (any[]) | ParsingError;
    export const parseBooleanExpression: (exp: string) => (any[]) | ParsingError;
    export const parseInequalityChemistryExpression: (exp: string) => (any[]) | ParsingError;
    export const parseInequalityNuclearExpression: (exp: string) => (any[]) | ParsingError;
    export type ParsingError = { error: { offset: number, token: { value: string } }, message: string, stack: string };
}

type Nullable<T> = T | null | undefined
