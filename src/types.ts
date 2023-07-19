export interface FSAdapter {
  read: (path: string) => Promise<string>
}
