/** @type {import('tailwindcss').Config} */
const defaultTheme = require("tailwindcss/defaultTheme");
const colors = require("tailwindcss/colors");
const {
  default: flattenColorPalette,
} = require("tailwindcss/lib/util/flattenColorPalette");

function addVariablesForColors({ addBase, theme }) {
  let allColors = flattenColorPalette(theme("colors"));
  let newVars = Object.fromEntries(
    Object.entries(allColors).map(([key, val]) => [`--${key}`, val])
  );

  addBase({
    ":root": newVars,
  });
}

module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/lib/**/*.{js,jsx,ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: 'true',
      padding: '2rem',
      screens: {
        '2xl': '1400px'
      }
    },
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'sans-serif']
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        }
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0'
          },
          to: {
            height: 'var(--radix-accordion-content-height)'
          }
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)'
          },
          to: {
            height: '0'
          }
        },
        meteor: {
          '0%': {
            transform: 'rotate(215deg) translateX(0)',
            opacity: '1'
          },
          '70%': {
            opacity: '1'
          },
          '100%': {
            transform: 'rotate(215deg) translateX(-500px)',
            opacity: '0'
          }
        },
        // Pulso de videojuego: el eco crece y se desvanece, y descansa un poco
        // antes del siguiente.
        'slot-pulse': {
          '0%': { opacity: '0.9', transform: 'scale(1)' },
          '65%, 100%': { opacity: '0', transform: 'scale(1.55)' }
        },
        'headline-impact': {
          '0%': { opacity: '0', transform: 'scale(1.9)', filter: 'blur(8px)' },
          '40%': { opacity: '1', filter: 'blur(0)' },
          '55%': { transform: 'scale(0.93)' },
          '72%': { transform: 'scale(1.03)' },
          '86%': { transform: 'scale(0.99)' },
          '100%': { opacity: '1', transform: 'scale(1)', filter: 'blur(0)' }
        },
        // Salto de una letra cuando cae una palabra a su lado. La altura llega
        // en --hop, distinta para cada letra.
        'letter-hop': {
          '0%, 100%': { transform: 'translateY(0)' },
          '30%': { transform: 'translateY(calc(var(--hop) * -1))' },
          '62%': { transform: 'translateY(calc(var(--hop) * 0.2))' },
          '82%': { transform: 'translateY(calc(var(--hop) * -0.06))' }
        },
        'letter-in': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        // Purpurina en dos capas, para que el vuelo sea un arco de verdad: de
        // lado avanza siempre igual, y en vertical sube frenando hasta --up y cae
        // acelerando hasta --fall (las curvas son las de una parabola).
        'sparkle-x': {
          '0%': { opacity: '1', transform: 'translateX(0)' },
          '55%': { opacity: '1' },
          '100%': { opacity: '0', transform: 'translateX(var(--x))' }
        },
        'sparkle-y': {
          '0%': {
            transform: 'translateY(0) scale(0.4)',
            animationTimingFunction: 'cubic-bezier(0.33, 0.66, 0.66, 1)'
          },
          '42%': {
            transform: 'translateY(var(--up)) scale(1) rotate(140deg)',
            animationTimingFunction: 'cubic-bezier(0.33, 0, 0.66, 0.33)'
          },
          '100%': { transform: 'translateY(var(--fall)) scale(0.8) rotate(330deg)' }
        },
        // Los colores de la IA avanzan muy despacio en diagonal, hacia la esquina
        // de arriba a la izquierda. Cada elemento ensena medio ciclo (de azul a rosa) y el
        // recorrido es justo un ciclo, asi no hay salto. El tamano va aqui para que
        // no dependa del orden de las clases.
        'ai-flow': {
          from: { backgroundSize: '400% 400%', backgroundPosition: '0% 0%' },
          to: { backgroundSize: '400% 400%', backgroundPosition: '66.667% 66.667%' }
        },
        shine: {
          '0%': {
            'background-position': '0% 0%'
          },
          '50%': {
            'background-position': '100% 100%'
          },
          to: {
            'background-position': '0% 0%'
          }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        meteor: 'meteor 5s linear infinite',
        'slot-pulse': 'slot-pulse 1.5s cubic-bezier(0.2, 0.6, 0.35, 1) infinite',
        'headline-impact': 'headline-impact 0.6s cubic-bezier(0.2, 0.7, 0.3, 1) backwards',
        'letter-hop': 'letter-hop 0.42s cubic-bezier(0.3, 0.7, 0.4, 1)',
        'letter-in': 'letter-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards',
        'sparkle-x': 'sparkle-x 0.85s linear forwards',
        'sparkle-y': 'sparkle-y 0.85s both',
        'ai-flow': 'ai-flow 12s linear infinite',
        shine: 'shine var(--duration) infinite linear'
      }
    }
  },
  plugins: [
    require("tailwindcss-animate"),
    addVariablesForColors
  ]
}