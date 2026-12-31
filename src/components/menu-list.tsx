type MenuListProps = {
  categories: {
    id: string;
    name: string;
    menuItems: {
      id: string;
      name: string;
      price: number;
    }[];
  }[];
};

export function MenuList({ categories }: MenuListProps) {
  if (categories.length === 0) {
    return <p>No menu categories found.</p>;
  }

  return (
    <div className="space-y-8">
      {categories.map((category) => (
        <section key={category.id}>
          <h2 className="mb-3 border-b border-black pb-2 text-xl font-medium">
            {category.name}
          </h2>
          {category.menuItems.length === 0 ? (
            <p>No available items.</p>
          ) : (
            <ul className="space-y-2">
              {category.menuItems.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between gap-4"
                >
                  <span>{item.name}</span>
                  <span>Rs. {item.price}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
