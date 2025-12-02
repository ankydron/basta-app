# 🎨 BASTA - Quick Design Reference

## Color Variables (Use These!)

```css
/* Primary Colors */
var(--primary-purple)       /* #7c3aed - Main brand color */
var(--primary-purple-dark)  /* #5b21b6 - Darker variant */
var(--primary-purple-light) /* #a78bfa - Lighter variant */

/* Accent Colors */
var(--accent-pink)   /* #ec4899 - Pink highlights */
var(--accent-cyan)   /* #06b6d4 - Cyan accents */
var(--accent-green)  /* #10b981 - Success/prices */
var(--accent-orange) /* #f59e0b - NCERT/warnings */
var(--accent-red)    /* #ef4444 - Errors/delete */

/* Gradients */
var(--gradient-primary)    /* Purple gradient - main actions */
var(--gradient-secondary)  /* Pink gradient - special items */
var(--gradient-success)    /* Blue-cyan gradient - available */
var(--gradient-warm)       /* Pink-yellow gradient - NCERT */
var(--gradient-cool)       /* Cyan-purple gradient - accents */
var(--gradient-neon)       /* Pink-purple gradient - highlights */

/* Backgrounds */
var(--bg-dark)    /* #0a0118 - Main background */
var(--bg-darker)  /* #050010 - Deeper background */
var(--bg-card)    /* rgba(15, 5, 30, 0.85) - Card background */
var(--bg-glass)   /* rgba(255, 255, 255, 0.05) - Glass effect */

/* Text Colors */
var(--text-primary)   /* #ffffff - Main text */
var(--text-secondary) /* #e9d5ff - Secondary text */
var(--text-muted)     /* #c4b5fd - Muted text */

/* Borders */
var(--border-primary) /* rgba(167, 139, 250, 0.3) - Main borders */
var(--border-glow)    /* rgba(124, 58, 237, 0.5) - Glowing borders */

/* Shadows */
var(--shadow-sm)   /* Small shadow */
var(--shadow-md)   /* Medium shadow */
var(--shadow-lg)   /* Large shadow */
var(--shadow-xl)   /* Extra large shadow */
var(--shadow-neon) /* Neon glow effect */
```

## Common CSS Patterns

### Glassmorphism Card
```css
background: var(--bg-card);
backdrop-filter: blur(20px);
border: 2px solid var(--border-primary);
border-radius: 20px;
box-shadow: var(--shadow-lg);
```

### Gradient Button
```css
background: var(--gradient-primary);
border: 2px solid var(--primary-purple);
border-radius: 10px;
transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
```

### Hover Effect
```css
.element:hover {
    transform: translateY(-5px);
    box-shadow: var(--shadow-neon);
    border-color: var(--primary-purple-light);
}
```

### Glow Text
```css
text-shadow: 
    0 0 10px rgba(167, 139, 250, 0.8),
    0 0 20px rgba(124, 58, 237, 0.6),
    0 0 40px rgba(124, 58, 237, 0.4);
```

### Pill Shape
```css
border-radius: 50px;
padding: 1rem 2rem;
```

### Focus State
```css
.input:focus {
    outline: none;
    border-color: var(--primary-purple-light);
    box-shadow: 0 0 0 4px rgba(167, 139, 250, 0.1),
                var(--shadow-neon);
    transform: translateY(-2px);
}
```

## Animation Timing

- **Fast**: 0.2s - Small interactions
- **Normal**: 0.3s - Most transitions
- **Slow**: 0.4s - Large movements
- **Easing**: `cubic-bezier(0.4, 0, 0.2, 1)` - Smooth acceleration

## Spacing Scale

- **xs**: 0.5rem (8px)
- **sm**: 1rem (16px)
- **md**: 1.5rem (24px)
- **lg**: 2rem (32px)
- **xl**: 2.5rem (40px)
- **2xl**: 3rem (48px)

## Border Radius Scale

- **Small**: 5px - Inputs, small buttons
- **Medium**: 10px - Cards, buttons
- **Large**: 15px - Modals, large cards
- **XL**: 20px - Main containers
- **Pill**: 50px - Pill-shaped elements
- **Circle**: 50% - Avatars, icons

## Font Sizes

- **Tiny**: 6px - Small badges
- **Small**: 8px - Meta info, timestamps
- **Normal**: 10px - Body text, inputs
- **Medium**: 12-13px - Headings, titles
- **Large**: 15-18px - Page titles
- **XL**: 2rem+ - Hero text

## Key Classes

### Layout
- `.split-layout` - Split screen auth
- `.header-bar` - Top navigation
- `.hero-banner` - Hero section
- `.main-content` - Main content area

### Components
- `.book-card` - Book listing card
- `.book-image` - Book cover image
- `.book-card-content` - Card content wrapper
- `.modal-overlay` - Modal background
- `.modal-content` - Modal container
- `.chat-widget` - Chat interface

### Buttons
- `.btn` - Base button
- `.btn-primary` - Primary action
- `.btn-green` - Success action
- `.btn-orange` - Warning action
- `.btn-red` - Danger action

### Badges
- `.campus-badge` - Same campus
- `.priority-badge` - Same city
- `.search-badge` - Search match
- `.ncert-badge` - NCERT book

### States
- `.hidden` - Hide element
- `.active` - Active state
- `.search-match` - Search result

## Tips for Consistency

1. **Always use CSS variables** instead of hardcoded colors
2. **Use the spacing scale** for margins and padding
3. **Apply transitions** to all interactive elements
4. **Add hover effects** to clickable items
5. **Use backdrop-filter** for glassmorphism
6. **Include box-shadows** for depth
7. **Round corners** appropriately
8. **Add subtle animations** for polish

## Quick Checklist for New Elements

- [ ] Uses CSS variables for colors
- [ ] Has proper border-radius
- [ ] Includes transition property
- [ ] Has hover state defined
- [ ] Uses appropriate shadow
- [ ] Follows spacing scale
- [ ] Has glassmorphism if applicable
- [ ] Includes focus state for inputs
- [ ] Uses gradient where appropriate
- [ ] Has proper text hierarchy

---

**Remember**: The goal is a premium, modern feel with smooth interactions and vibrant colors!
