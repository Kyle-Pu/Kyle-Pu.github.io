import React, { useState, useEffect } from 'react'
import { Link } from "react-router-dom"
import "./Blog.css"
import { getBlogPosts, getExcerpt } from "./blogUtils"
import { db } from "../../firebase"
import { collection, addDoc, Timestamp } from 'firebase/firestore'

function Blog() {
  let [showFilters, setShowFilters] = useState("");
  let [filter, setFilter] = useState([]);
  let [person, setPerson] = useState(""); // Name of person who wants to subscribe to blog
  let [phone_number, setPhoneNumber] = useState(""); // Phone number of subscriber
  let [showSubscribe, setShowSubscribe] = useState(false); // Whether or not to show the subscription box

  const posts = getBlogPosts()

  // Get tags data to enable filtering by tags
  const allTags = new Set()
  posts.forEach((post) => post.tags.forEach((t) => allTags.add(t))) // Add all tags to set
  const tagFilters = Array.from(allTags)

  const handleClick = () => {
    showFilters === "ShowDropdown" ? setShowFilters("") : setShowFilters("ShowDropdown"); // Toggle dropdown visibility. Show dropdown when "Filter" button is clicked. Hide when clicked again
  }

  const handleFilter = (val) => {
    // Normal tags
    if (filter.includes(val)) {
      let indRemove = filter.indexOf(val) // Toggle specific filter off if clicked again
      setFilter(filter.filter((t, ind) => {
        if (ind !== indRemove) {
          return t
        }
      }));
    } else {
      setFilter([...filter, val]) // Add selected filter to filters list if not already there
    }

    // Check for clear all. Note: this check MUST come AFTER the check for normal tags to avoid adding a "Clear All" filter
    if (val === "Clear All") {
      setFilter([])
    }

    setShowFilters(""); // Make filters list disappear if a filter is clicked (most common scenario is user selects just one tag)
  }

  // Submit phone number for updates when blog posts come out
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await addDoc(collection(db, 'phone_numbers'), {
        name: person,
        phone_number: phone_number,
        created: Timestamp.now()
      })
    } catch (err) {
      alert(err)
    }

    // Reset subscription box
    setShowSubscribe(false)
    setPerson("")
    setPhoneNumber("")

  }

  const handleName = (e) => {
    setPerson(e.target.value)
  }

  const handleNumber = (e) => {
    setPhoneNumber(e.target.value)
  }

  const handleSubClick = (e) => {
    setShowSubscribe(!showSubscribe)
  }

  const visiblePosts = posts.filter((post) => filter.length === 0 || filter.every((t) => post.tags.includes(t)))

  useEffect(() => {
    // Google AdSense
    const script = document.createElement("script")
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7288742389789708"
    script.async = true
    script.crossOrigin = "anonymous"
    document.head.appendChild(script)

    return () => {
      document.head.removeChild(script);
    }
  }, [])

  return (
    <div className="Container">
      {/*
      <div className="SubscriptionContainer">
        <button className="DropdownButton" onClick={handleSubClick}>Subscribe!</button>

        <div className={showSubscribe ? "popup" : "nopopup"}>
          <p>Wanna stay in the loop? Subscribe to get notified when new blog posts come out!</p>
          <p>Your name and number are stored securely and never given to any third party. Actual text notifications are a work in progress at the moment (09/23/2022)</p>
          <form onSubmit={handleSubmit}>
            <label>Name</label><br />
            <input type="text" id="name" name="name" value={person} onChange={handleName} /><br />
            <label>Phone Number</label><br />
            <input type="text" id="number" name="number" value={phone_number} onChange={handleNumber} /><br />
            <input type="submit"></input>
          </form>
        </div>
      </div>
       */}
      <br />

      <div className="TagsContainer">
        <button onClick={handleClick} className="DropdownButton">{showFilters === "" ? <txt>Filter</txt> : <txt>Close</txt>}</button>
        <div className={"Dropdown" + " " + showFilters}>
          {tagFilters.map((t) => <p className="tagFilter" onClick={() => handleFilter(t)} value="{t}">#{t}</p>)}
          <p className="tagFilter" style={{ "border": "1px solid blue" }} value="Clear All" onClick={() => handleFilter("Clear All")}>Clear All</p>
        </div>
        {filter.length !== 0 ? filter.map((f) => <txt className="FilterStatus">#{f}</txt>) : ""}
      </div>

      <br /><br />

      <div className="PostList">
        {visiblePosts.length === 0 ?
          <p className="NoPosts">No posts match these filters yet!</p>
          :
          visiblePosts.map((post) => (
            <article className="PostCard" key={post.slug}>
              <h1 className="Title">
                <Link className="PostLink" to={`/Blog/${post.slug}`}>{post.title}</Link>
              </h1>
              <div className="PostMeta">
                <h2 className="Date">{post.date}</h2>
                <h2 className="Tag"> #{post.tags.join(" #")}</h2>
              </div>
              <p className="Excerpt">{getExcerpt(post.content)}</p>
              <Link className="ReadMore" to={`/Blog/${post.slug}`}>Read the post →</Link>
            </article>
          ))
        }
      </div>
    </div>
  );
}

export default Blog;
