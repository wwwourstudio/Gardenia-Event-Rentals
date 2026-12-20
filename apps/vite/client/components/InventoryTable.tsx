import { Flower2, Pencil } from "lucide-react";
import { money, useRentals, type Product } from "../lib/rental-store";

export function InventoryTable({ products, date, onEdit }: { products: Product[]; date: string; onEdit: (product: Product) => void }) {
  const { available } = useRentals();
  return <div className="overflow-x-auto">
    <table className="w-full text-left"><thead><tr className="border-y border-border bg-secondary">
      <th className="type-caption whitespace-nowrap px-ds-lg py-ds-md text-muted-foreground">Rental / SKU</th>
      <th className="type-caption px-ds-lg py-ds-md text-muted-foreground">Category</th>
      <th className="type-caption whitespace-nowrap px-ds-lg py-ds-md text-muted-foreground">Daily rate</th>
      <th className="type-caption px-ds-lg py-ds-md text-muted-foreground">Stock</th>
      <th className="type-caption px-ds-lg py-ds-md text-muted-foreground">Available</th>
      <th className="type-caption px-ds-lg py-ds-md text-muted-foreground">Status</th>
      <th className="px-ds-md py-ds-md"><span className="sr-only">Edit</span></th>
    </tr></thead><tbody>{products.map((product, index) => <tr key={product.id} className="border-b border-border last:border-0 hover:bg-secondary/40">
      <td className="px-ds-lg py-ds-lg"><button onClick={() => onEdit(product)} className="type-label whitespace-nowrap text-left hover:underline">{product.name}</button><p className="type-caption mt-ds-xs text-muted-foreground">{product.id}</p></td>
      <td className="type-caption whitespace-nowrap px-ds-lg py-ds-lg text-muted-foreground">{product.category}</td>
      <td className="type-label px-ds-lg py-ds-lg">{money(product.price)}</td>
      <td className="type-caption px-ds-lg py-ds-lg">{product.stock}</td>
      <td className="px-ds-lg py-ds-lg"><span data-low={available(product.id, date) < 5} className="type-caption bg-accent px-ds-sm py-ds-xs text-accent-foreground data-[low=true]:bg-warning data-[low=true]:text-warning-foreground">{available(product.id, date)}</span></td>
      <td className="type-caption px-ds-lg py-ds-lg"><span data-active={product.active} className="text-muted-foreground data-[active=true]:text-foreground">{product.active ? "Active" : "Archived"}</span></td>
      <td className="px-ds-md py-ds-lg"><button aria-label={`Edit ${product.name}`} onClick={() => onEdit(product)} className="p-ds-sm"><Pencil size={16} strokeWidth={1.4} /></button></td>
    </tr>)}</tbody></table>
    {!products.length && <div className="p-ds-2xl text-center"><Flower2 size={32} strokeWidth={1} className="mx-auto mb-ds-md text-muted-foreground" /><h3 className="type-heading">A fresh start.</h3><p className="type-body mt-ds-sm text-muted-foreground">No rentals match these filters. Try another search or add a new piece.</p></div>}
  </div>;
}
