
"use client";

import { useCallback, useEffect, useState } from "react";
import { Product } from "@/types/product";

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const MAX_FEATURED = 4;

  const getProducts = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/products", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load products.");
      }

      setProducts(data.products || []);
    } catch (error) {
      console.error("Product loading error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  async function updateProduct(
    id: number,
    updates: { active?: boolean; starred?: boolean }
  ) {
    if (updatingId !== null) return;

    setUpdatingId(id);

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update product.");
      }

      await getProducts();
    } catch (error) {
      console.error("Product update error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Product update failed."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  useEffect(() => {
    getProducts();

    const handleProductsUpdated = () => {
      getProducts();
    };

    window.addEventListener(
      "admin-products-updated",
      handleProductsUpdated
    );

    return () => {
      window.removeEventListener(
        "admin-products-updated",
        handleProductsUpdated
      );
    };
  }, [getProducts]);

  const featuredCount = products.filter(
    (product) => product.starred
  ).length;

  if (loading) {
    return (
      <div className="rounded-[32px] border border-[#e8dfd2] bg-white p-8">
        Loading products...
      </div>
    );
  }

  return (
    <div className="rounded-[32px] border border-[#e8dfd2] bg-white p-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-medium">
          Products
        </h2>

        <span className="rounded-full bg-yellow-100 px-4 py-2 text-sm font-medium text-yellow-700">
          Featured {featuredCount}/{MAX_FEATURED}
        </span>
      </div>

      {products.length === 0 ? (
        <p className="text-sm text-gray-500">
          No products found.
        </p>
      ) : (
        <div className="space-y-4">
          {products.map((product) => {
            const disableFeature =
              !product.starred &&
              featuredCount >= MAX_FEATURED;

            const updating = updatingId === product.id;

            return (
              <div
                key={product.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e8dfd2] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <h3 className="font-medium">
                    {product.name}
                  </h3>

                  <div className="mt-1 flex items-center gap-2">
                    {product.discount_price > 0 ? (
                      <>
                        <span className="font-semibold text-[#2a1a12]">
                          ₹{product.discount_price}
                        </span>

                        <span className="text-sm text-gray-500 line-through">
                          ₹{product.price}
                        </span>
                      </>
                    ) : (
                      <span className="font-semibold text-[#2a1a12]">
                        ₹{product.price}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm text-black/50">
                    ID: {product.id}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={
                      updating ||
                      updatingId !== null ||
                      disableFeature
                    }
                    onClick={() =>
                      updateProduct(product.id, {
                        starred: !product.starred,
                      })
                    }
                    className={`rounded-full px-5 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      product.starred
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {updating
                      ? "Updating..."
                      : product.starred
                        ? "⭐ Featured"
                        : "☆ Feature"}
                  </button>

                  <button
                    type="button"
                    disabled={updating || updatingId !== null}
                    onClick={() =>
                      updateProduct(product.id, {
                        active: !product.active,
                      })
                    }
                    className={`rounded-full px-5 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      product.active
                        ? "bg-green-100 text-green-700 hover:bg-green-200"
                        : "bg-red-100 text-red-700 hover:bg-red-200"
                    }`}
                  >
                    {updating
                      ? "Updating..."
                      : product.active
                        ? "Active"
                        : "Inactive"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
