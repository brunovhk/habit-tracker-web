import { useId, useMemo, type ComponentProps } from 'react';
import { listTimezones } from '@/shared/utils/timezones';
import { TextField } from './TextField';

type TimezoneFieldProps = Omit<ComponentProps<typeof TextField>, 'list' | 'label'> & {
  label?: string;
};

/** A text field with autocomplete over every IANA timezone the browser knows. */
export function TimezoneField({ label = 'Timezone', ...props }: TimezoneFieldProps) {
  const listId = useId();
  const timezones = useMemo(() => listTimezones(), []);

  return (
    <>
      <TextField label={label} list={listId} autoComplete="off" {...props} />
      <datalist id={listId}>
        {timezones.map((timezone) => (
          <option key={timezone} value={timezone} />
        ))}
      </datalist>
    </>
  );
}
