
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Product, ProductAvailability } from "@/types/product";

type ProductFilter = "all" | "active" | "inactive";
type AvailabilityFilter = "all" | ProductAvailability;

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");

  const MAX_FEATURED = 4;

  const getProducts = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/admin/products", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load products.");
      }

      setProducts(data.products || []);
    } catch (err) {
      console.error("Product loading error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  async function updateProduct(
    id: number,
    updates: {
      active?: boolean;
      starred?: boolean;
      availability?: ProductAvailability;
    }
  ) {
    if (updatingId !== null) return;

    setUpdatingId(id);
    setError("");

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
    } catch (err) {
      console.error("Product update error:", err);
      setError(
        err instanceof Error ? err.message : "Product update failed."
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

  const activeCount = products.filter(
    (product) => product.active
  ).length;

  const inactiveCount = products.length - activeCount;

  const availableCount = products.filter(
    (product) => product.availability === "available"
  ).length;

  const soldOutCount = products.filter(
    (product) => product.availability === "sold_out"
  ).length;

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        String(product.id).includes(query);

      const matchesStatus =
        filter === "all" ||
        (filter === "active" && product.active) ||
        (filter === "inactive" && !product.active);

      const matchesAvailability =
        availabilityFilter === "all" ||
        product.availability === availabilityFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesAvailability
      );
    });
  }, [products, search, filter, availabilityFilter]);

  if (loading) {
    return (
      <div className="rounded-[32px] border border-[#e8dfd2] bg-white p-8">
        <p className="text-sm text-black/50">
          Loading marketplace products...
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-[32px] border border-[#e8dfd2] bg-white p-6 sm:p-8">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#c79a4a]">
            Marketplace
          </p>

          <h2 className="text-2xl font-medium text-[#1f1a17] sm:text-3xl">
            Product Management
          </h2>

          <p className="mt-2 text-sm text-black/50">
            Manage product visibility, availability and featured products.
          </p>
        </div>

        <div className="rounded-2xl bg-[#faf7f2] px-5 py-3">
          <p className="text-xs text-black/50">Featured products</p>
          <p className="mt-1 text-xl font-semibold text-[#1f1a17]">
            {featuredCount}
            <span className="text-sm font-normal text-black/40">
              {" "}/ {MAX_FEATURED}
            </span>
          </p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#e8dfd2] p-4">
          <p className="text-xs text-black/50">Total products</p>
          <p className="mt-2 text-2xl font-semibold text-[#1f1a17]">
            {products.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8dfd2] p-4">
          <p className="text-xs text-black/50">Active</p>
          <p className="mt-2 text-2xl font-semibold text-green-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8dfd2] p-4">
          <p className="text-xs text-black/50">Available</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700">
            {availableCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8dfd2] p-4">
          <p className="text-xs text-black/50">Sold out</p>
          <p className="mt-2 text-2xl font-semibold text-red-600">
            {soldOutCount}
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-600">
          Inactive: {inactiveCount}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={getProducts}
            className="text-sm font-semibold text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mb-6 space-y-5">
        <div className="w-full lg:max-w-sm">
          <label
            htmlFor="product-search"
            className="mb-2 block text-sm font-medium text-[#1f1a17]"
          >
            Search products
          </label>

          <input
            id="product-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, category or ID..."
            className="w-full rounded-xl border border-[#e8dfd2] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#c79a4a]"
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium text-[#1f1a17]">
              Publication status
            </p>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    filter === option.value
                      ? "bg-[#1f1a17] text-white"
                      : "border border-[#e8dfd2] text-gray-600 hover:bg-[#faf7f2]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#1f1a17]">
              Availability
            </p>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "available", label: "Available" },
                  { value: "sold_out", label: "Sold Out" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={
                    availabilityFilter === option.value
                  }
                  onClick={() =>
                    setAvailabilityFilter(option.value)
                  }
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    availabilityFilter === option.value
                      ? "bg-[#1f1a17] text-white"
                      : "border border-[#e8dfd2] text-gray-600 hover:bg-[#faf7f2]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl bg-[#faf7f2] px-6 py-14 text-center">
          <p className="font-medium text-[#1f1a17]">
            No products found
          </p>
          <p className="mt-2 text-sm text-black/50">
            Products added to your marketplace will appear here.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl bg-[#faf7f2] px-6 py-14 text-center">
          <p className="font-medium text-[#1f1a17]">
            No matching products
          </p>
          <p className="mt-2 text-sm text-black/50">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-black/50">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </div>

          {filteredProducts.map((product) => {
            const disableFeature =
              !product.starred && featuredCount >= MAX_FEATURED;

            const updating = updatingId === product.id;
            const isAvailable = product.availability === "available";

            return (
              <article
                key={product.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-[#e8dfd2] p-5 transition hover:border-[#d7c5a8] sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium text-[#1f1a17]">
                      {product.name}
                    </h3>

                    {product.starred && (
                      <span className="rounded-full bg-[#f6eddd] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#936b2d]">
                        Featured
                      </span>
                    )}

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                        product.active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {product.active ? "Published" : "Unpublished"}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                        isAvailable
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {isAvailable ? "Available" : "Sold Out"}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-black/45">
                    {product.category} · ID: {product.id}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {product.discount_price > 0 ? (
                      <>
                        <span className="font-semibold text-[#2a1a12]">
                          ₹{product.discount_price.toLocaleString("en-IN")}
                        </span>

                        <span className="text-sm text-gray-400 line-through">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>
                      </>
                    ) : (
                      <span className="font-semibold text-[#2a1a12]">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      updating ||
                      updatingId !== null ||
                      disableFeature
                    }
                    title={
                      disableFeature
                        ? `You can feature a maximum of ${MAX_FEATURED} products.`
                        : undefined
                    }
                    onClick={() =>
                      updateProduct(product.id, {
                        starred: !product.starred,
                      })
                    }
                    className={`rounded-full px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      product.starred
                        ? "bg-[#f6eddd] text-[#936b2d] hover:bg-[#efe1c5]"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {updating
                      ? "Updating..."
                      : product.starred
                        ? "★ Featured"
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
                    className={`rounded-full px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      product.active
                        ? "bg-green-50 text-green-700 hover:bg-green-100"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {updating
                      ? "Updating..."
                      : product.active
                        ? "Deactivate"
                        : "Activate"}
                  </button>

                  <button
                    type="button"
                    disabled={updating || updatingId !== null}
                    onClick={() =>
                      updateProduct(product.id, {
                        availability: isAvailable
                          ? "sold_out"
                          : "available",
                      })
                    }
                    className={`rounded-full px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      isAvailable
                        ? "bg-red-50 text-red-700 hover:bg-red-100"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {updating
                      ? "Updating..."
                      : isAvailable
                        ? "Mark Sold Out"
                        : "Mark Available"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
