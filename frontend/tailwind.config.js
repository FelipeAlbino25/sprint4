const token = (name) => `rgb(var(--color-${name}-rgb) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
      },
      fontSize: {
        "display-lg": [
          "var(--text-display-lg)",
          {
            lineHeight: "var(--text-display-lg--line-height)",
            fontWeight: "var(--text-display-lg--font-weight)",
            letterSpacing: "var(--text-display-lg--letter-spacing)",
          },
        ],
        "headline-lg": [
          "var(--text-headline-lg)",
          {
            lineHeight: "var(--text-headline-lg--line-height)",
            fontWeight: "var(--text-headline-lg--font-weight)",
            letterSpacing: "var(--text-headline-lg--letter-spacing)",
          },
        ],
        "headline-lg-mobile": [
          "var(--text-headline-lg-mobile)",
          {
            lineHeight: "var(--text-headline-lg-mobile--line-height)",
            fontWeight: "var(--text-headline-lg-mobile--font-weight)",
            letterSpacing: "var(--text-headline-lg-mobile--letter-spacing)",
          },
        ],
        "headline-md": [
          "var(--text-headline-md)",
          {
            lineHeight: "var(--text-headline-md--line-height)",
            fontWeight: "var(--text-headline-md--font-weight)",
          },
        ],
        "body-lg": [
          "var(--text-body-lg)",
          {
            lineHeight: "var(--text-body-lg--line-height)",
            fontWeight: "var(--text-body-lg--font-weight)",
          },
        ],
        "body-md": [
          "var(--text-body-md)",
          {
            lineHeight: "var(--text-body-md--line-height)",
            fontWeight: "var(--text-body-md--font-weight)",
          },
        ],
        "label-md": [
          "var(--text-label-md)",
          {
            lineHeight: "var(--text-label-md--line-height)",
            fontWeight: "var(--text-label-md--font-weight)",
            letterSpacing: "var(--text-label-md--letter-spacing)",
          },
        ],
        "label-sm": [
          "var(--text-label-sm)",
          {
            lineHeight: "var(--text-label-sm--line-height)",
            fontWeight: "var(--text-label-sm--font-weight)",
          },
        ],
      },
      colors: {
        surface: {
          DEFAULT: token("surface"),
          dim: token("surface-dim"),
          bright: token("surface-bright"),
          lowest: token("surface-container-lowest"),
          low: token("surface-container-low"),
          container: token("surface-container"),
          high: token("surface-container-high"),
          highest: token("surface-container-highest"),
          variant: token("surface-variant"),
        },
        "on-surface": token("on-surface"),
        "on-surface-variant": token("on-surface-variant"),
        "inverse-surface": token("inverse-surface"),
        "inverse-on-surface": token("inverse-on-surface"),
        outline: token("outline"),
        "outline-variant": token("outline-variant"),
        "surface-tint": token("surface-tint"),
        primary: {
          DEFAULT: token("primary"),
          deep: token("primary-deep"),
          dark: token("primary-dark"),
          container: token("primary-container"),
          fixed: token("primary-fixed"),
          "fixed-dim": token("primary-fixed-dim"),
        },
        "on-primary": token("on-primary"),
        "on-primary-container": token("on-primary-container"),
        "on-primary-fixed": token("on-primary-fixed"),
        "on-primary-fixed-variant": token("on-primary-fixed-variant"),
        "inverse-primary": token("inverse-primary"),
        secondary: {
          DEFAULT: token("secondary"),
          container: token("secondary-container"),
          fixed: token("secondary-fixed"),
          "fixed-dim": token("secondary-fixed-dim"),
        },
        "on-secondary": token("on-secondary"),
        "on-secondary-container": token("on-secondary-container"),
        "on-secondary-fixed": token("on-secondary-fixed"),
        "on-secondary-fixed-variant": token("on-secondary-fixed-variant"),
        tertiary: {
          DEFAULT: token("tertiary"),
          container: token("tertiary-container"),
          fixed: token("tertiary-fixed"),
          "fixed-dim": token("tertiary-fixed-dim"),
        },
        "on-tertiary": token("on-tertiary"),
        "on-tertiary-container": token("on-tertiary-container"),
        "on-tertiary-fixed": token("on-tertiary-fixed"),
        "on-tertiary-fixed-variant": token("on-tertiary-fixed-variant"),
        error: {
          DEFAULT: token("error"),
          container: token("error-container"),
        },
        "on-error": token("on-error"),
        "on-error-container": token("on-error-container"),
        background: token("background"),
        "on-background": token("on-background"),
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius-base)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        full: "var(--radius-full)",
      },
      boxShadow: {
        ambient: "var(--shadow-ambient)",
        lift: "var(--shadow-lift)",
        modal: "var(--shadow-modal)",
        "focus-primary": "var(--shadow-focus-primary)",
        "status-primary": "var(--shadow-status-primary)",
      },
      spacing: {
        unit: "var(--spacing-unit)",
        gutter: "var(--spacing-gutter)",
        "margin-mobile": "var(--spacing-margin-mobile)",
        "margin-desktop": "var(--spacing-margin-desktop)",
      },
      maxWidth: {
        container: "var(--container-max)",
      },
      screens: {
        "max-1050": { max: "1050px" },
        "max-900": { max: "900px" },
        "max-760": { max: "760px" },
        "max-500": { max: "500px" },
      },
    },
  },
  plugins: [],
};
