/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Montserrat", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontWeight: {
        normal: "400",
        medium: "500",
      },
      borderRadius: {
        sm: "6px",
      },
      colors: {
        // Fondo - crema premium
        crema: {
          DEFAULT: "#FFFFFF",
          oscuro: "#EEF1F5",
          suave: "#F1F4F8",
        },
        // Texto principal fintech
        tinta: {
          DEFAULT: "#0F172A",
          suave: "#64748B",
          apagado: "#94A3B8",
        },
        // BORDE premium
        borde: {
          DEFAULT: "#E2E8F0",
          suave: "#F1F5F9",
        },
        // AZUL - Botones principales fintech premium
        azul: {
          DEFAULT: "#4A7BD6",
          oscuro: "#1E3A8A",
          hover: "#3D6BC2",
          claro: "#DBEAFE",
          "super-claro": "#EFF6FF",
          ink: "#172554",
        },
        // Compat: tu clase terracota ahora renderiza AZUL (no rompe nada)
        terracota: {
          DEFAULT: "#4A7BD6",
          oscuro: "#1E3A8A",
          suave: "#EFF6FF",
        },
        // Estados
        exito: {
          DEFAULT: "#177245",
          bg: "#E7F6EC",
        },
      hoja: {
        DEFAULT: "#5F9E7A",
        bg: "#EEF6F0",
        texto: "#2F6B4A",
      },
      naranja: {
        DEFAULT: "#F2A65A",
        bg: "#FFF4E8",
        texto: "#6B3A08",
      },
      azulSuave: "#5B8DEF",
      azulFondo: "#EEF4FB",
      error: {
        DEFAULT: "#B42318",
        bg: "#FDECEA",
        borde: "#F5B5B0",
      },
      aviso: {
        DEFAULT: "#8A5A00",
        bg: "#FFF3D6",
        borde: "#F0D48A",
      },
      cancelacion: {
        DEFAULT: "#475467",
        bg: "#EEF1F5",
        borde: "#D0D7E3",
      },
      },
      boxShadow: {
        suave: "0 8px 30px rgba(15, 23, 42, 0.06)",
        fintech: "0 1px 3px rgba(15,23,42,0.08), 0 8px 24px rgba(15,23,42,0.08)",
        "fintech-hover": "0 4px 12px rgba(15,23,42,0.10), 0 16px 32px rgba(15,23,42,0.10)",
        "boton-azul": "0 1px 2px rgba(29,78,216,0.1), 0 4px 12px rgba(29,78,216,0.15)",
      },
    },
  },
  plugins: [],
};
