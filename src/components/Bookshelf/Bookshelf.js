import React, { useState, useEffect, useRef } from 'react';
import './Bookshelf.css';
import { bookshelfData } from './bookshelfData';

function Bookshelf() {
  const [showFilters, setShowFilters] = useState("");
  const [selectedTypes, setSelectedTypes] = useState([]);
  const tagsContainerRef = useRef(null);

  const allTypes = Array.from(
    new Set(bookshelfData.flatMap((group) => group.items.map((item) => item.type)))
  );

  const toggleDropdown = () => {
    setShowFilters((prev) => (prev === "" ? "ShowDropdown" : ""));
  };

  // Close the dropdown when clicking anywhere outside of it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        tagsContainerRef.current &&
        !tagsContainerRef.current.contains(event.target)
      ) {
        setShowFilters("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleFilter = (type) => {
    if (type === "Clear All") {
      setSelectedTypes([]);
      return;
    }

    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const visibleGroups = bookshelfData
    .map((group) => ({
      ...group,
      items:
        selectedTypes.length === 0
          ? group.items
          : group.items.filter((item) => selectedTypes.includes(item.type)),
    }))
    .filter((group) => group.items.length > 0);

  const filterControls = (
    <div className="TagsContainer" ref={tagsContainerRef}>
      <button onClick={toggleDropdown} className="DropdownButton">
        {showFilters === "" ? "Filter" : "Close"}
      </button>
      <div className={`Dropdown ${showFilters}`}>
        {allTypes.map((type) => (
          <p
            key={type}
            className="tagFilter"
            onClick={() => handleFilter(type)}
          >
            #{type}
          </p>
        ))}
        <p
          className="tagFilter"
          style={{ border: "1px solid blue" }}
          onClick={() => handleFilter("Clear All")}
        >
          Clear All
        </p>
      </div>
      {selectedTypes.map((type) => (
        <span key={type} className="FilterStatus">
          #{type}
        </span>
      ))}
    </div>
  );

  return (
    <div className="BookshelfContainer">
      {visibleGroups.map((group, groupIndex) => (
        <div className="BookshelfSection" key={group.year}>
          <div className="BookshelfHeadingRow">
            <h1 className="BookshelfYear">{group.year} Notable Reads</h1>
            {groupIndex === 0 && filterControls}
          </div>
          <ul className="BookshelfList">
            {group.items.map((item, index) => (
              <li className="BookshelfItem" key={`${group.year}-${index}`}>
                {item.url ? (
                  <a
                    className="BookshelfLink"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.title}
                  </a>
                ) : (
                  <span className="BookshelfTitle">{item.title}</span>
                )}
                {(Array.isArray(item.author)
                  ? item.author
                  : item.author
                  ? [item.author]
                  : []
                ).map((author) => (
                  <span key={author} className="BookshelfAuthor">
                    {author}
                  </span>
                ))}
                <span className="BookshelfType">#{item.type}</span>
                {item.note && <p className="BookshelfNote">{item.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default Bookshelf;
