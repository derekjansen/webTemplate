import { Pipe, PipeTransform } from '@angular/core';

const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Formats integer cents as dollars: 3800 -> $38.00 */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(cents: number | null | undefined): string {
    return fmt.format((cents ?? 0) / 100);
  }
}
