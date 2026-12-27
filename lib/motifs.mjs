// What Nana can knit. "." is background, "#" the main yarn, "o" the second yarn. Rows are written top first.
const art = (s) => s.trim().split("\n").map((r) => r.trim());

export const MOTIFS = {
  tree: art(`
    .....o.....
    .....#.....
    ....###....
    ...#o###...
    ....###....
    ...#####...
    ..###o###..
    ...#####...
    ..#o#####..
    .#######o#.
    .....#.....`),
  reindeer: art(`
    #.#...#.#..
    .##...##...
    ..#####....
    ..#o#o#....
    o######....
    ...####....
    ...########
    ...########
    ...#.#..#.#
    ...#.#..#.#
    ...o.o..o.o`),
  snowflake: art(`
    .....#.....
    ..#..#..#..
    ...#.#.#...
    .#..###..#.
    ..#.#o#.#..
    ####ooo####
    ..#.#o#.#..
    .#..###..#.
    ...#.#.#...
    ..#..#..#..
    .....#.....`),
  beetle: art(`
    .#.....#.
    ..#...#..
    ...###...
    #.#o#o#.#
    .#######.
    ..##o##..
    ##.#o#.##
    ..##o##..
    .#.###.#.
    #.......#`),
  star: art(`
    ....#....
    ....#....
    ...###...
    #########
    .###o###.
    ..##o##..
    ..#####..
    .###.###.
    .#.....#.`),
  moon: art(`
    ..####...
    .###.....
    ###....o.
    ##.......
    ##...o...
    ###.....o
    .###...#.
    ..#####..
    ...###...`),
  gift: art(`
    ..oo.oo..
    .o..o..o.
    ..ooooo..
    ####o####
    ####o####
    ooooooooo
    ####o####
    ####o####
    ####o####`),
  rocket: art(`
    ...#...
    ..###..
    ..#o#..
    ..#o#..
    ..###..
    ..###..
    .#####.
    ##.#.##
    #..o..#
    ..ooo..
    ...o...`),
  fork: art(`
    #.#.#..#.
    #.#.#.###
    #.#.#.###
    #####.###
    .###...#.
    ..#....#.
    ..#....#.
    ..#....#.
    ..o....o.`),
  chatter: art(`
    .#######.
    #########
    ##o#o#o##
    #########
    .#######.
    ..##.....
    .##......
    ##.......`),
  moth: art(`
    #...#...#
    ##.#o#.##
    ####o####
    .###o###.
    ..##o##..
    .###o###.
    .##.o.##.
    ....o....`),
  heart: art(`
    .##...##.
    ####.####
    ##o######
    #########
    .#######.
    ..#####..
    ...###...
    ....#....`),
  cat: art(`
    #.....#...
    ##...##...
    #######...
    #o###o#..#
    ###o###..#
    .#####...#
    .######.##
    .########.
    .########.
    .##.o.##..`),
  robot: art(`
    ....o....
    ....#....
    .#######.
    .#oo#oo#.
    .#######.
    .##ooo##.
    .#######.
    ..#...#..
    .###.###.`),
  mug: art(`
    ..o.o....
    .o.o.....
    ..o.o....
    #######..
    #######.#
    ##o#o##.#
    #######.#
    #######..
    .#####...`),
};

/** Why each kind of GitHub event becomes what it becomes. */
export const MEANING = {
  tree: "pushes", moon: "pushes after ten at night, Greenwich time", reindeer: "pull requests", beetle: "issues", chatter: "comments", star: "stars given out", fork: "forks",
  gift: "new things started", moth: "things deleted", rocket: "releases", heart: "things shared", robot: "work done by a robot", cat: "new company", mug: "pushes before eleven in the morning, Greenwich time", snowflake: "this and that",
};

/** The same, when there is only one of it. */
export const ONE = {
  tree: "a push", moon: "a push after ten at night, Greenwich time", reindeer: "a pull request", beetle: "an issue", chatter: "a comment", star: "a star given out", fork: "a fork",
  gift: "something new started", moth: "something deleted", rocket: "a release", heart: "something shared", robot: "a robot's work", cat: "new company", mug: "a push before eleven in the morning, Greenwich time", snowflake: "this and that",
};

export function motifFor(event) {
  const hour = new Date(event.created_at).getUTCHours();
  if (/\[bot\]$/.test(event.actor?.login ?? "")) return "robot";
  switch (event.type) {
    case "PushEvent": return hour >= 22 || hour < 5 ? "moon" : hour < 11 ? "mug" : "tree";
    case "PullRequestEvent": case "PullRequestReviewEvent": return "reindeer";
    case "IssuesEvent": return "beetle";
    case "IssueCommentEvent": case "PullRequestReviewCommentEvent": case "CommitCommentEvent": case "DiscussionEvent": return "chatter";
    case "WatchEvent": return "star";
    case "ForkEvent": return "fork";
    case "CreateEvent": return "gift";
    case "DeleteEvent": return "moth";
    case "ReleaseEvent": return "rocket";
    case "PublicEvent": case "SponsorshipEvent": return "heart";
    case "MemberEvent": return "cat";
    case "GollumEvent": return "heart";
    default: return "snowflake";
  }
}

export const GLYPHS = new Map(Object.entries({ "A": ".#.#.#####.##.#", "B": "##.#.###.#.###.", "C": ".###..#..#...##", "D": "##.#.##.##.###.", "E": "####..##.#..###", "F": "####..##.#..#..", "G": ".###..#.##.#.##", "H": "#.##.#####.##.#", "I": "###.#..#..#.###", "J": "..#..#..##.#.#.", "K": "#.##.###.#.##.#", "L": "#..#..#..#..###", "M": "#.#####.##.##.#", "N": "##.#.##.##.##.#", "O": ".#.#.##.##.#.#.", "P": "##.#.###.#..#..", "Q": ".#.#.##.##.#.##", "R": "##.#.###.#.##.#", "S": ".###...#...###.", "T": "###.#..#..#..#.", "U": "#.##.##.##.####", "V": "#.##.##.##.#.#.", "W": "#.##.##.#####.#", "X": "#.##.#.#.#.##.#", "Y": "#.##.#.#..#..#.", "Z": "###..#.#.#..###", "0": "####.##.##.####", "1": ".#.##..#..#.###", "2": "##...#.#.#..###", "3": "##...#.#...###.", "4": "#.##.####..#..#", "5": "####..##...###.", "6": ".###..####.####", "7": "###..#.#..#..#.", "8": "####.#####.####", "9": "####.####..###.", "-": "......###......", "!": ".#..#..#.....#." }).map(([k, v]) => [k, [0, 3, 6, 9, 12].map((i) => v.slice(i, i + 3))]));
/** Words in letters three stitches wide, each stitch doubled in height so they can be read across a room. */
export function lettering(text) {
  const clean = text.toUpperCase().replace(/[^A-Z0-9\-! ]/g, "").slice(0, 16), rows = Array.from({ length: 5 }, () => "");
  for (const ch of clean) for (let r = 0; r < 5; r++) rows[r] += (GLYPHS.get(ch)?.[r] ?? "...") + ".";
  return rows.flatMap((r) => [r, r]);
}
