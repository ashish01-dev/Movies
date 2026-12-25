/** Winter snowfall is active from December 1 through January 6, local time. */
export function isWinterWindow(date: Date): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 1) || (month === 0 && day <= 6);
}
