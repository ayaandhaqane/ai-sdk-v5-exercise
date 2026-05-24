import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.review.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.user.deleteMany();
  await prisma.joke.deleteMany();

  const movies = await Promise.all(
    [
      {
        title: "Inception",
        year: 2010,
        genre: "Sci-Fi",
        rating: 8.8,
        director: "Christopher Nolan",
        description: "A thief who steals corporate secrets through dream-sharing technology.",
      },
      {
        title: "Interstellar",
        year: 2014,
        genre: "Sci-Fi",
        rating: 8.6,
        director: "Christopher Nolan",
        description: "A team of explorers travel through a wormhole in space.",
      },
      {
        title: "The Matrix",
        year: 1999,
        genre: "Sci-Fi",
        rating: 8.7,
        director: "The Wachowskis",
        description: "A computer hacker learns about the true nature of his reality.",
      },
      {
        title: "The Dark Knight",
        year: 2008,
        genre: "Action",
        rating: 9.0,
        director: "Christopher Nolan",
        description: "Batman faces the Joker, a criminal mastermind.",
      },
      {
        title: "Pulp Fiction",
        year: 1994,
        genre: "Crime",
        rating: 8.9,
        director: "Quentin Tarantino",
        description: "The lives of two mob hitmen, a boxer, and a pair of diner bandits intertwine.",
      },
      {
        title: "Forrest Gump",
        year: 1994,
        genre: "Drama",
        rating: 8.8,
        director: "Robert Zemeckis",
        description: "The presidencies, wars, and events through the eyes of a simple Alabama man.",
      },
      {
        title: "The Shawshank Redemption",
        year: 1994,
        genre: "Drama",
        rating: 9.3,
        director: "Frank Darabont",
        description: "Two imprisoned men bond over years, finding solace and redemption.",
      },
      {
        title: "Spirited Away",
        year: 2001,
        genre: "Animation",
        rating: 8.6,
        director: "Hayao Miyazaki",
        description: "A girl enters a world ruled by spirits where humans are changed into beasts.",
      },
      {
        title: "Parasite",
        year: 2019,
        genre: "Thriller",
        rating: 8.5,
        director: "Bong Joon-ho",
        description: "A poor family schemes to become employed by a wealthy household.",
      },
      {
        title: "Blade Runner 2049",
        year: 2017,
        genre: "Sci-Fi",
        rating: 8.0,
        director: "Denis Villeneuve",
        description: "A new blade runner uncovers a secret that could plunge society into chaos.",
      },
    ].map((m) => prisma.movie.create({ data: m }))
  );

  const users = await Promise.all(
    [
      { name: "Alice Johnson", email: "alice@example.com", age: 28, favoriteGenre: "Sci-Fi" },
      { name: "Bob Smith", email: "bob@example.com", age: 34, favoriteGenre: "Action" },
      { name: "Carol Davis", email: "carol@example.com", age: 22, favoriteGenre: "Drama" },
      { name: "Dan Wilson", email: "dan@example.com", age: 41, favoriteGenre: "Crime" },
      { name: "Eve Brown", email: "eve@example.com", age: 19, favoriteGenre: "Animation" },
      { name: "Frank Miller", email: "frank@example.com", age: 55, favoriteGenre: "Thriller" },
    ].map((u) => prisma.user.create({ data: u }))
  );

  await Promise.all([
    prisma.review.create({
      data: { movieId: movies[0].id, userId: users[0].id, rating: 9.0, comment: "Mind-bending masterpiece." },
    }),
    prisma.review.create({
      data: { movieId: movies[3].id, userId: users[1].id, rating: 9.5, comment: "Best Batman movie ever." },
    }),
    prisma.review.create({
      data: { movieId: movies[6].id, userId: users[2].id, rating: 10, comment: "Profoundly moving." },
    }),
    prisma.review.create({
      data: { movieId: movies[1].id, userId: users[0].id, rating: 8.5, comment: "Cried in space." },
    }),
  ]);

  await prisma.joke.createMany({
    data: [
      { joke: "Why don't scientists trust atoms? Because they make up everything.", category: "dad" },
      { joke: "I told my computer I needed a break — it said 'no problem, I'll go to sleep.'", category: "programming" },
      { joke: "Why do programmers prefer dark mode? Because light attracts bugs.", category: "programming" },
      { joke: "I'm reading a book about anti-gravity. It's impossible to put down.", category: "dad" },
      { joke: "How do you organize a space party? You planet.", category: "general" },
    ],
  });

  console.log(`Seeded ${movies.length} movies, ${users.length} users, 4 reviews, 5 jokes.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
