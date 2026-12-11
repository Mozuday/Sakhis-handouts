
import Image from "next/image";
import Link from "next/link";

import { Product } from "@/types/product";

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const isSoldOut = product.availability === "sold_out";

  return (
    <Link
      href={`/product/${product.slug}`}
      className="
        group
        overflow-hidden
        rounded-[32px]
        border
        border-[#e8dfd2]
        bg-white
        transition
        hover:-translate-y-2
        hover:shadow-xl
      "
    >
      {/* Product Image */}
      <div className="relative aspect-square bg-[#f5f0e8]">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className={`
            object-cover
            transition
            duration-500
            ${isSoldOut ? "grayscale-[35%]" : "group-hover:scale-105"}
          `}
        />

        {isSoldOut && (
          <>
            <div className="absolute inset-0 bg-black/10" />

            <span
              className="
                absolute
                left-4
                top-4
                rounded-full
                bg-[#2a1a12]
                px-6
                py-4
                text-xs
                font-semibold
                uppercase
                tracking-wider
                text-white
                shadow-md
              "
            >
              Sold Out
            </span>
          </>
        )}
      </div>

      {/* Product Details */}
      <div className="p-6">
        <p className="mb-2 text-sm text-[#b88a44]">
          {product.category}
        </p>

        <h3 className="text-xl font-medium">
          {product.name}
        </h3>

        <p className="mt-3 line-clamp-2 text-black/60">
          {product.description}
        </p>

        {/* Price and Action */}
        <div className="mt-5 flex items-center justify-between">
          <div className="flex flex-col">
            {product.discount_price > 0 ? (
              <>
                <span className="text-lg font-semibold text-[#2a1a12]">
                  ₹{product.discount_price}
                </span>

                <span className="text-sm text-gray-500 line-through">
                  ₹{product.price}
                </span>
              </>
            ) : (
              <span className="text-lg font-semibold text-[#2a1a12]">
                ₹{product.price}
              </span>
            )}
          </div>

          <span
            className={`
              rounded-full
              px-4
              py-2
              text-sm
              ${
                isSoldOut
                  ? "border border-[#2a1a12]/20 bg-white text-[#2a1a12]"
                  : "bg-[#2a1a12] text-white"
              }
            `}
          >
            View
          </span>
        </div>
      </div>
    </Link>
  );
}
