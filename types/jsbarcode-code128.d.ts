declare module "jsbarcode/bin/barcodes/CODE128/CODE128_AUTO" {
  export default class CODE128 {
    constructor(data: string, options: object);
    valid(): boolean;
    encode(): { data: string; text: string };
  }
}
