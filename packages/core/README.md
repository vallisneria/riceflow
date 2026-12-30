# @riceflow/core

Calculate data intervals for a five-field cron schedule in an IANA time zone.

```sh
npm install @riceflow/core
```

```js
import { interval } from '@riceflow/core';

const context = interval('0 0 * * *', 'Asia/Seoul', {
  createdAt: '2026-01-02T00:05:00+09:00',
});
console.log(context.ds); // 2026-01-01
```

`createdAt` selects the last completed interval. For a backfill, pass
`{ logicalDate: '2026-01-01' }` to select the first interval starting on that date.
The optional fourth argument sets the output time zone.
