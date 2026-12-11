export type ProductAvailability = "available" | "sold_out";

export interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  discount_price: number;
  category: string;
  image: string;
  description: string;
  active: boolean;
  starred: boolean;
  availability: ProductAvailability;
}