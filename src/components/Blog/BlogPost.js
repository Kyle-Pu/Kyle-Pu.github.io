import React, { useState, useEffect } from 'react'
import { Link, useParams } from "react-router-dom"
import "./Blog.css"
import { getBlogPosts } from "./blogUtils"
import { db } from "../../firebase"
import { collection, addDoc, Timestamp, getDocs } from 'firebase/firestore'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, getAuth, sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import Modal from "./Modal"

function BlogPost() {
  const auth = getAuth();

  const { slug } = useParams()
  const posts = getBlogPosts()
  const post = posts.find((p) => p.slug === slug)
  const title = post ? post.title : ""

  let [person, setPerson] = useState("");
  let [userEmail, setUserEmail] = useState("");
  let [userPassword, setUserPassword] = useState("");

  let [modalMessage, setModalMessage] = useState("");
  let [showModal, setShowModal] = useState(false);

  // A person can only comment on one post at a time
  let [commentpost, setCommentpost] = useState("") // The post currently being commented on
  let [comment, setComment] = useState("")

  let [allComments, setAllComments] = useState({})
  let [signedIn, setSignedIn] = useState(false);

  const handleModalUpdate = message => {
    setModalMessage(message);
    setShowModal(true);
  }

  // Sign up a user
  const sendEmail = async () => {
    await sendEmailVerification(auth.currentUser)
      .then(() => {
        // Verification email sent successfully
      })
      .catch((error) => {
        // Handle errors
      });
  }

  const signUp = async (email, password, name) => {
    await createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        // Signed up user
        console.log("User signed up:", userCredential.user);
        sendEmail();
        setUserEmail("");
        setUserPassword("");
        setSignedIn(true);
      })
      .catch((error) => {
        // Handle errors
        const errorCode = error.code;
        const errorMessage = error.message;
        console.error("Error signing up user:", errorCode, errorMessage);

        if (errorCode === "auth/email-already-in-use") {
          handleModalUpdate("The email address you provided is already in use.")
        } else if (errorCode === "auth/invalid-email") {
          handleModalUpdate("Please ensure your email is valid.");
        } else {
          handleModalUpdate("Please ensure your password is at least 6 characters long.");
        }

      });
  };

  const logIn = async (email, password) => {
    await signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        // Signed in user
        console.log("User signed in:", userCredential.user);
        setSignedIn(true);
      }).catch((error) => {
        // Handle errors
        const errorCode = error.code;
        const errorMessage = error.message;
        console.error("Error signing in user:", errorMessage);

        if (errorCode === "auth/invalid-email") {
          handleModalUpdate("The email address you've entered does not match any accounts.");
        } else if (errorCode === "auth/wrong-password") {
          handleModalUpdate("Your password is incorrect.");
        } else if (errorCode === "auth/too-many-requests") {
          handleModalUpdate("Access to this account has been temporarily disabled due to many failed login attempts. Try again later.")
        }

      });
  };

  const logOut = async () => {
    await signOut(auth)
      .then(() => {
        // User signed out
        console.log("User signed out");
        console.log(auth.currentUser)
      }).then(() => {
        setSignedIn(false);
        window.location.reload();
        window.scrollTo(0, 0);
      })
      .catch((error) => {
        // Handle errors
        const errorMessage = error.message;
        console.error("Error signing out user:", errorMessage);
      });
  };

  const submitComment = async (title) => {
    if (auth.currentUser === null || !auth.currentUser.emailVerified) {
      sendEmail();
      handleModalUpdate("Before we post your comment, please verify your email address by clicking the link we just sent you! Please note if you just verified your email, you may have to log out and log back in.")
    } else { // User is authenticated

      // Clear the comment box, state update refreshes page so comment now shows on the live site!
      setComment("")

      try {
        // Hierarchical data, see documentation (https://firebase.google.com/docs/firestore/data-model#hierarchical-data)
        await addDoc(collection(db, "comments", title, "posts"), {
          author: person,
          comment: comment,
          created: Timestamp.now()
        });
        window.location.reload();
      } catch (err) {
        handleModalUpdate(err);
      }
    }
  }

  // Keep track of which post is being commented on so that it only appears in the currently typed in comment box. We don't need the same behavior for name, since that should be same across all comments
  const handleChangingComment = (e, title) => {
    setCommentpost(title)
    setComment(e.target.value)
  }

  const handleName = (e) => {
    setPerson(e.target.value)
  }

  const handleEmail = (e) => {
    setUserEmail(e.target.value)
  }

  const handlePassword = (e) => {
    setUserPassword(e.target.value)
  }

  const handleCloseModal = () => {
    setShowModal(false);
  }

  // Start each post at the top of the page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug])

  useEffect(() => {
    if (!post) {
      return
    }

    // Fetch all comments
    let comms = {}

    const loadComments = async () => {
      var querySnapshot = await getDocs(collection(db, "comments", title, "posts"))
      var all = querySnapshot.docs.map((doc) => "\"" + doc.data().comment + "\"" + " -" + doc.data().author)

      if (typeof all !== 'undefined' && all.length > 0) {
        comms = { ...comms, [title]: all }

      } else {
        comms = { ...comms, [title]: ["No comments yet!"] }
      }

      // YOU HAVE TO HAVE TO put this part INSIDE of the async function, or else things don't work. Spent a lot of time debugging this haha.
      setAllComments(comms)
    }
    loadComments()

    // Google AdSense
    const script = document.createElement("script")
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7288742389789708"
    script.async = true
    script.crossOrigin = "anonymous"
    document.head.appendChild(script)

    return () => {
      document.head.removeChild(script);
    }
  }, [title])

  if (!post) {
    return (
      <div className="Container">
        <br />
        <Link className="BackLink" to="/Blog">← All posts</Link>
        <h1 className="Title">Post not found</h1>
        <p>That blog post doesn't exist (or the link is out of date).</p>
      </div>
    )
  }

  return (
    <div className="Container">
      <Modal visible={showModal} message={{ title: "Warning", content: modalMessage }} onClose={handleCloseModal} />

      <br />

      <div className="BPost">
        <Link className="BackLink" to="/Blog">← All posts</Link>

        <h1 className="Title">{title}</h1>
        <div className="PostMeta">
          <h2 className="Date">{post.date}</h2>
          <h2 className="Tag"> #{post.tags.join(" #")}</h2>
        </div>

        <div className="Content">{post.content}</div>

        <div className="Comments">

          <h3>Comments</h3>

          {typeof allComments[title] !== 'undefined' ? allComments[title].map((com) => <p>{com}</p>) : <p>No comments yet!</p>}

          {auth.currentUser !== null ?
            <div>
              <form onSubmit={(e) => { e.preventDefault(); submitComment(title) }}>
                <label>Comment</label><br />
                <textarea class="comment-box" cols="100" rows="5" value={commentpost === title ? comment : ""} onChange={event => handleChangingComment(event, title)}></textarea><br />

                <label>Name</label><br />
                <input class="comment-box" type="text" value={person} onChange={handleName}></input><br /><br />

                <input class="post-button" type="submit" value="Post!"></input>
              </form>
              <form onSubmit={(e) => { e.preventDefault(); logOut() }}>
                <input class="post-button" type="submit" value="Log Out"></input>
              </form>
            </div>
            :
            <div>
              <form onSubmit={(e) => { e.preventDefault(); logIn(userEmail, userPassword) }}>
                <label>Email</label>
                <textarea class="comment-box" value={userEmail} onChange={handleEmail}></textarea><br />

                <label>Password</label>
                <input class="comment-box" type="password" value={userPassword} onChange={handlePassword}></input><br /><br />

                <label>Log in to leave a comment</label><br />
                <input class="post-button" type="submit" value="Log In"></input> {" "}
              </form>
              <form onSubmit={(e) => { e.preventDefault(); signUp(userEmail, userPassword) }}>
                <input class="post-button" type="submit" value="Sign Up"></input>
              </form>
            </div>
          }


        </div>
      </div>
    </div>
  );
}

export default BlogPost;
