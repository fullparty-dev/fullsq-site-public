/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
  	extend: {
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  				colors: {
			background: 'hsl(var(--theme-background))',
			foreground: 'hsl(var(--theme-foreground))',
			card: {
				DEFAULT: 'hsl(var(--theme-card))',
				foreground: 'hsl(var(--theme-card-foreground))'
			},
			popover: {
				DEFAULT: 'hsl(var(--theme-popover))',
				foreground: 'hsl(var(--theme-popover-foreground))'
			},
			primary: {
				DEFAULT: 'hsl(var(--theme-primary))',
				foreground: 'hsl(var(--theme-primary-foreground))'
			},
			secondary: {
				DEFAULT: 'hsl(var(--theme-secondary))',
				foreground: 'hsl(var(--theme-secondary-foreground))'
			},
			muted: {
				DEFAULT: 'hsl(var(--theme-muted))',
				foreground: 'hsl(var(--theme-muted-foreground))'
			},
			accent: {
				DEFAULT: 'hsl(var(--theme-accent))',
				foreground: 'hsl(var(--theme-accent-foreground))'
			},
			destructive: {
				DEFAULT: 'hsl(var(--theme-destructive))',
				foreground: 'hsl(var(--theme-destructive-foreground))'
			},
			border: 'hsl(var(--theme-border))',
			input: 'hsl(var(--theme-input))',
			ring: 'hsl(var(--theme-ring))',
  			
  		},
  		keyframes: {
  			'logo-spin': {
  				'0%': {
  					transform: 'rotate(0deg)',
  					opacity: '1',
  					filter: 'brightness(1) drop-shadow(0 0 4px rgba(154, 106, 202, 0.3))'
  				},
  				'50%': {
  					opacity: '0.85',
  					filter: 'brightness(1.2) drop-shadow(0 0 8px rgba(154, 106, 202, 0.5))'
  				},
  				'100%': {
  					transform: 'rotate(360deg)',
  					opacity: '1',
  					filter: 'brightness(1) drop-shadow(0 0 4px rgba(154, 106, 202, 0.3))'
  				}
  			}
  		},
  		animation: {
  			'logo-spin': 'logo-spin 2s cubic-bezier(0.4, 0, 0.2, 1) infinite'
  		}
  	}
  },
  plugins: [import("tailwindcss-animate")],
}

