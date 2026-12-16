import Head from "next/head";
import HomePage from "../src/Pages/Home";

export default function Home(props) {
  return (
    <>
      <Head>
        <title>Rayane Tayache · NLP research &amp; data science</title>
      </Head>
      <HomePage {...props} />
    </>
  );
}
