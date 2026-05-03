import { env } from './config/env';
import { app } from './app';

app.listen(env.PORT, () => {
  if (env.NODE_ENV !== 'production') {
    console.log(`Server listening on port ${env.PORT}`);
  }
});
