# UI kit: Musée 2046

One look for every page: the museum, and the tools ported from vallomar (Réserver, Assistant hors ligne, Pour les IA). Use these components; **never** add a colour, font, radius or shadow of your own.

```tsx
import { PageHeader, Section, Card, Grid, Button, Badge, Chip, Field, Input, Table, Notice, Stat } from "@/components/ui";
```

| Component | Use |
|---|---|
| `PageHeader badge title lead` | Top of every page. Put the accent word in `<em>`. |
| `Section title` | A band of content (site width and spacing). |
| `Card tone="default \| accent \| paper"` (alias `Box`) | A box. `accent` = highlighted, `paper` = like a cartel. |
| `Grid` | Responsive grid of cards. |
| `Button variant="primary \| secondary \| ghost" href?` | One primary action per screen. With `href` it renders a link. |
| `Badge tone="ok \| warn \| danger"?` | Small status label. |
| `Chip aria-pressed` | Choice or toggle pill. |
| `Field id label hint multiline?` / `Input` | Labelled input or textarea (accessible). |
| `Table caption` | Data table, with `<thead>` and `<th scope>`. |
| `Notice tone title icon` (alias `Alert`) | Message box. `danger` is announced (`role="alert"`). |
| `Stat value label` | A measured number. |

**Tokens** (`tokens.css`, on `:root`, loaded by both layouts):
- colours: `--ui-bg`, `--ui-surface`, `--ui-ink`, `--ui-muted`, `--ui-line`, `--ui-accent`, `--ui-chip`, `--ui-paper`, `--ui-ok`, `--ui-warn`, `--ui-danger`;
- type: `--ui-display` (titles), `--ui-body`;
- shape: `--ui-r-paper` 4px, `--ui-r-card` 16px, `--ui-r-pill`; spacing: `--ui-gap`, `--ui-pad`.

**Rules:**
- No emoji; icons come from `lucide-react`.
- Western digits.
- Targets at least 44 px.
- Focus is always visible.
- Text in French.
