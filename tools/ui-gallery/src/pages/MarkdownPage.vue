<script setup lang="ts">
import { AmberMarkdown } from '@amber-hub/ui'
import UsageNote from '../components/UsageNote.vue'
import chartUrl from '../assets/compound-interest-chart.png'

const note = `Money grows on the money it already earned. That's **compound interest**, and over long
periods it beats *simple interest* by a wide margin.

# The formula

The value after \`n\` years is \`P × (1 + r)^n\`, where \`P\` is the starting amount and \`r\` the
yearly rate.

![10.000 € at 6% a year, compound and simple](${chartUrl})

## Rules of thumb

1. **Rule of 72:** years to double ≈ 72 / rate in percent
   - at 6%, that's about 12 years
   - at 9%, about 8 years
2. Fees compound too, so ~~ignore them~~ compare them.

### Course checklist

- [x] Lesson 1: why saving early matters
- [x] Lesson 2: the formula
- [ ] Lesson 3: taxes on interest

> The most powerful force in the universe is compound interest.
> Usually, and wrongly, credited to Einstein.

#### Worked example

| Year | Simple | Compound |
| ---- | -----: | -------: |
| 0 | 10.000 € | 10.000 € |
| 10 | 16.000 € | 17.908 € |
| 20 | 22.000 € | 32.071 € |
| 30 | 28.000 € | 57.435 € |

\`\`\`js
const value = (start, rate, years) => start * (1 + rate) ** years
value(10000, 0.06, 30) // 57434.91
\`\`\`

---

Source: https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator
and the [previous note](/apps/notes/n/saving-basics).`

const wide = `| Asset | Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| ETF | 1.020 € | 1.034 € | 1.051 € | 1.047 € | 1.063 € | 1.080 € | 1.092 € | 1.088 € | 1.101 € | 1.119 € | 1.131 € | 1.140 € |`

// The closing script tag is built from two pieces, so the SFC parser doesn't end this script
// block on it.
const unsafe = `<script>alert('hi')<${'/'}script> stays text, and so does <b>this</b>.

[A javascript: link](javascript:alert(1)) isn't a link.`

const usage = [
  'AmberMarkdown takes the Markdown as source and fills the width it gets. Give it a column of about 720px or less for comfortable lines.',
  'Web links open in a new tab. Other links, such as an app path, stay plain links: listen for clicks on the viewer to handle them in the app.',
]
</script>

<template>
  <UsageNote :notes="usage" />

  <h2 class="section-heading">A note</h2>
  <div class="frame">
    <AmberMarkdown :source="note" />
  </div>

  <h2 class="section-heading">A wide table</h2>
  <p class="note">It scrolls sideways in its own box, so the page never does.</p>
  <div class="frame">
    <AmberMarkdown :source="wide" />
  </div>

  <h2 class="section-heading">Raw HTML and unsafe links</h2>
  <div class="frame">
    <AmberMarkdown :source="unsafe" />
  </div>
</template>

<style scoped>
.section-heading {
  margin: var(--amber-space-8) 0 var(--amber-space-4);
  font-size: var(--amber-type-subheading-size);
  font-weight: var(--amber-type-subheading-weight);
  line-height: var(--amber-type-subheading-line-height);
}

.frame {
  max-width: 720px;
  padding: var(--amber-space-6);
  border: 1px dashed var(--amber-raised);
  border-radius: var(--amber-radius-lg);
  background: var(--amber-base);
}

.note {
  margin: 0 0 var(--amber-space-4);
  color: var(--amber-text-secondary);
}
</style>
