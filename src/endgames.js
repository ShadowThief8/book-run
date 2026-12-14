/*
  Book Run endgames
  -----------------
  Lessons in the order experts teach them (basic mates, king and pawn, pawn endgames, queen and rook
  endings, the wrong bishop). Each lesson has the method in a few lines and practice positions.
    goal   "mate": checkmate. "win": mate, or promote a pawn and keep the win. "draw": hold for `hold` of your moves.
           "auto": each position says by itself (a win to keep, or a draw to hold).
    gen    random positions of this material instead of fixed ones (queen and rook mates).
    seeds  practice positions (FEN), side to move is you. Every one was checked with the Lichess tablebase.
           In play each one is also mirrored and swapped to the other colour, so you meet many versions.
*/
window.BOOKRUN_ENDGAMES = {
 "groups": [
  {
   "id": "mates",
   "name": "Checkmates"
  },
  {
   "id": "kpk",
   "name": "King and pawn"
  },
  {
   "id": "pawns",
   "name": "Pawn endgames"
  },
  {
   "id": "queen",
   "name": "Queen against pawn"
  },
  {
   "id": "rook",
   "name": "Rook endgames"
  },
  {
   "id": "minor",
   "name": "Minor pieces"
  }
 ],
 "lessons": [
  {
   "id": "queen-mate",
   "group": "mates",
   "name": "Queen mate",
   "level": 1000,
   "goal": "mate",
   "gen": "KQk",
   "brief": "Checkmate a lone king with your king and queen.",
   "method": [
    "Shrink the box: put your queen a knight's move away from the enemy king and follow it as it moves. Every queen move takes squares away.",
    "Once the king is stuck on the edge, stop chasing it with the queen and walk your own king over.",
    "Mate on the edge: the queen gives check right next to the king, protected by your king, or from a distance while your king covers the escape squares.",
    "Stalemate is the only way to spoil it: until the mating move, always leave the enemy king a square to go to."
   ],
   "tip": "Keep the queen a knight's move away, bring your king, and never leave the king without a move unless it is mate.",
   "seeds": []
  },
  {
   "id": "rook-mate",
   "group": "mates",
   "name": "Rook mate",
   "level": 1000,
   "goal": "mate",
   "gen": "KRk",
   "brief": "Checkmate a lone king with your king and rook.",
   "method": [
    "Cut the king off with your rook along a rank or file, and push it back one line at a time.",
    "Bring your king up until the kings face each other with one square between them. Then check with the rook: the enemy king has to step back a line.",
    "If the kings don't face each other, make a waiting move with the rook along the same line, keeping it far from the enemy king so it can't be attacked.",
    "On the edge, that same check, with the kings facing each other, is mate."
   ],
   "tip": "Rook cuts the king off, your king walks up to face it, then check. Wait with the rook when the kings don't face each other.",
   "seeds": []
  },
  {
   "id": "square",
   "group": "kpk",
   "name": "The square of the pawn",
   "level": 1000,
   "goal": "auto",
   "brief": "Can the king catch the pawn? Count with the square, then run or catch.",
   "method": [
    "Picture a square with one side running from the pawn to its promotion square.",
    "If the defending king is inside that square, or steps into it on its move, it catches the pawn.",
    "If it can't, the pawn runs on its own: push it and don't waste a move with your king.",
    "A pawn that hasn't moved yet can jump two squares, so count its square from one rank further up."
   ],
   "tip": "Count the square: inside it the king catches the pawn, outside it the pawn runs.",
   "seeds": [
    "3K4/8/8/8/6P1/7k/8/8 w - - 0 1",
    "8/8/8/8/1P4k1/8/7K/8 w - - 0 1",
    "8/8/8/7K/8/3P4/5k2/8 w - - 0 1",
    "7K/8/8/8/2P5/k7/8/8 w - - 0 1",
    "8/8/8/8/2K5/6P1/7k/8 w - - 0 1",
    "8/K7/8/8/8/5P2/2k5/8 w - - 0 1",
    "8/K7/8/8/8/4P3/6k1/8 w - - 0 1",
    "8/8/8/8/7K/2P5/5k2/8 w - - 0 1",
    "8/8/8/8/K7/4P3/5k2/8 w - - 0 1",
    "8/8/8/8/2P5/4k2K/8/8 b - - 0 1",
    "2K5/8/8/8/1P6/4k3/8/8 b - - 0 1",
    "K4k2/8/8/8/8/3P4/8/8 b - - 0 1",
    "1K6/8/8/8/2P2k2/8/8/8 b - - 0 1",
    "5K2/8/8/8/3P4/5k2/8/8 b - - 0 1",
    "8/8/8/8/1K6/3k2P1/8/8 b - - 0 1",
    "8/8/1K6/8/6P1/3k4/8/8 b - - 0 1",
    "8/2K1k3/8/8/8/4P3/8/8 b - - 0 1",
    "8/7k/K7/8/4P3/8/8/8 b - - 0 1",
    "8/8/8/8/6k1/1P6/6K1/8 b - - 0 1",
    "8/6K1/8/2k5/8/5P2/8/8 b - - 0 1",
    "K7/8/8/8/2P2k2/8/8/8 b - - 0 1"
   ]
  },
  {
   "id": "key-squares",
   "group": "kpk",
   "name": "Key squares",
   "level": 1200,
   "goal": "win",
   "brief": "Get your king to a key square and the pawn queens by force.",
   "method": [
    "Every pawn has key squares. If your king reaches one, the pawn queens no matter who is to move.",
    "For a pawn on the 2nd, 3rd or 4th rank, the key squares are the three squares two ranks in front of it.",
    "For a pawn on the 5th or 6th rank, they are the three squares one rank and the three squares two ranks in front of it.",
    "For a rook pawn the only key squares are on the knight file next to it, on the 7th and 8th ranks.",
    "Lead with the king, not the pawn. Pushing too early moves the key squares away from your king and toward theirs."
   ],
   "tip": "Head for a key square with your king before you push the pawn.",
   "seeds": [
    "8/8/8/5k2/8/7K/6P1/8 w - - 0 1",
    "8/8/5k2/8/7K/6P1/8/8 w - - 0 1",
    "8/8/7k/5K2/6P1/8/8/8 w - - 0 1",
    "8/k7/3K4/1P6/8/8/8/8 w - - 0 1",
    "8/8/8/6k1/8/4K3/5P2/8 w - - 0 1",
    "8/8/3k4/8/1K6/2P5/8/8 w - - 0 1",
    "8/8/6k1/4K3/5P2/8/8/8 w - - 0 1",
    "8/3k4/8/K1P5/8/8/8/8 w - - 0 1",
    "8/8/8/8/4k3/2K5/3P4/8 w - - 0 1",
    "8/8/8/3k4/5K2/4P3/8/8 w - - 0 1",
    "8/5k2/8/3K4/4P3/8/8/8 w - - 0 1",
    "3k4/8/8/2K1P3/8/8/8/8 w - - 0 1",
    "8/8/8/8/5k2/7K/6P1/8 w - - 0 1",
    "8/8/k7/8/2K5/1P6/8/8 w - - 0 1",
    "8/8/k7/2K5/1P6/8/8/8 w - - 0 1",
    "2k5/8/8/1P1K4/8/8/8/8 w - - 0 1",
    "8/8/8/8/6k1/4K3/5P2/8 w - - 0 1",
    "8/8/8/3k4/1K6/2P5/8/8 w - - 0 1",
    "8/1k6/8/3K4/2P5/8/8/8 w - - 0 1",
    "3k4/8/8/K1P5/8/8/8/8 w - - 0 1",
    "8/8/8/5k2/8/3K4/4P3/8 w - - 0 1",
    "8/8/2k5/8/4K3/3P4/8/8 w - - 0 1",
    "8/8/4k3/2K5/3P4/8/8/8 w - - 0 1",
    "4k3/8/8/3PK3/8/8/8/8 w - - 0 1"
   ]
  },
  {
   "id": "opposition",
   "group": "kpk",
   "name": "The opposition",
   "level": 1200,
   "goal": "win",
   "brief": "Win the stand-off between the kings, then walk past.",
   "method": [
    "The kings are in opposition when they face each other on a file or rank with one square between. Whoever does not have to move holds the opposition.",
    "Holding the opposition forces the enemy king to give way, so your king can step past it toward a key square.",
    "Before you move, count: choose the square that leaves the kings facing each other with your opponent to move."
   ],
   "tip": "Find the move that leaves the kings facing each other with one square between, with your opponent to move.",
   "seeds": [
    "8/8/8/5k2/8/4K3/6P1/8 w - - 0 1",
    "8/8/8/8/8/kP6/3K4/8 w - - 0 1",
    "8/5k2/8/8/5KP1/8/8/8 w - - 0 1",
    "5k2/8/8/4K1P1/8/8/8/8 w - - 0 1",
    "8/8/8/7k/8/8/5P1K/8 w - - 0 1",
    "8/8/1k6/8/8/K1P5/8/8 w - - 0 1",
    "8/5k2/8/4K3/5P2/8/8/8 w - - 0 1",
    "8/8/8/1kP5/3K4/8/8/8 w - - 0 1",
    "1k6/8/2P5/1K6/8/8/8/8 w - - 0 1",
    "8/8/8/3k4/8/2K5/4P3/8 w - - 0 1",
    "8/8/8/8/8/3kP3/5K2/8 w - - 0 1",
    "8/2k5/8/8/1K1P4/8/8/8 w - - 0 1",
    "8/8/8/3kP3/5K2/8/8/8 w - - 0 1",
    "8/8/8/7k/8/8/6PK/8 w - - 0 1",
    "8/8/8/8/8/6Pk/4K3/8 w - - 0 1",
    "8/2k5/8/8/1P1K4/8/8/8 w - - 0 1",
    "8/k7/2K5/1P6/8/8/8/8 w - - 0 1",
    "8/8/8/3k4/8/8/3K1P2/8 w - - 0 1",
    "8/8/8/8/8/1kP5/3K4/8 w - - 0 1",
    "8/8/8/8/4kP2/6K1/8/8 w - - 0 1",
    "4k3/8/8/3K1P2/8/8/8/8 w - - 0 1",
    "6k1/8/5P2/6K1/8/8/8/8 w - - 0 1",
    "8/8/8/4k3/8/5K2/3P4/8 w - - 0 1",
    "8/8/2k5/8/8/2K1P3/8/8 w - - 0 1"
   ]
  },
  {
   "id": "opposition-defence",
   "group": "kpk",
   "name": "Defending with the opposition",
   "level": 1200,
   "goal": "draw",
   "hold": 10,
   "brief": "Stop the pawn by blocking the key squares and taking the opposition.",
   "method": [
    "Stand in front of the pawn and keep the attacking king away from the key squares.",
    "When the attacking king comes forward, take the opposition: face it with one square between, so it has to give way.",
    "If you have to retreat, go straight back, not to the side, so you can take the opposition again on the next rank.",
    "With the pawn on the 7th, your king in front and the opposition, it is stalemate or the pawn falls."
   ],
   "tip": "Stay in front of the pawn and take the opposition whenever the attacking king steps forward.",
   "seeds": [
    "8/8/3k4/8/8/2K5/1P6/8 b - - 0 1",
    "8/8/2k5/8/1K6/1P6/8/8 b - - 0 1",
    "4k3/8/8/5K2/6P1/8/8/8 b - - 0 1",
    "8/6k1/8/6PK/8/8/8/8 b - - 0 1",
    "8/3k4/6P1/8/4K3/8/8/8 b - - 0 1",
    "3k4/1P6/8/2K5/8/8/8/8 b - - 0 1",
    "8/8/8/5k2/8/4K3/2P5/8 b - - 0 1",
    "8/8/8/5k2/8/4KP2/8/8 b - - 0 1",
    "8/8/2k5/8/3K1P2/8/8/8 b - - 0 1",
    "4k3/7K/8/5P2/8/8/8/8 b - - 0 1",
    "8/8/2P2k2/8/4K3/8/8/8 b - - 0 1",
    "3k4/5P2/8/4K3/8/8/8/8 b - - 0 1",
    "8/8/3k4/8/8/4K3/3P4/8 b - - 0 1",
    "8/4k3/8/8/4K3/3P4/8/8 b - - 0 1",
    "5k2/8/8/5K2/3P4/8/8/8 b - - 0 1",
    "8/3k4/5K2/3P4/8/8/8/8 b - - 0 1"
   ]
  },
  {
   "id": "rook-pawn",
   "group": "kpk",
   "name": "The rook pawn draw",
   "level": 1200,
   "goal": "draw",
   "hold": 10,
   "brief": "A pawn on the a or h file can't be forced through if you reach the corner.",
   "method": [
    "A rook pawn queens on a corner square. If the defending king gets to that corner, the attacker can't win.",
    "Head straight for the corner in front of the pawn, or for the square next to it on the bishop file.",
    "Once you're there, stay there: the attacker can only stalemate you or let you out."
   ],
   "tip": "Run for the corner in front of the rook pawn and stay there.",
   "seeds": [
    "3k4/8/8/6KP/8/8/8/8 b - - 0 1",
    "8/8/3k4/7P/6K1/8/8/8 b - - 0 1",
    "6k1/8/8/6K1/8/8/P7/8 b - - 0 1",
    "8/8/8/8/8/P7/6k1/3K4 b - - 0 1",
    "3k4/8/8/7P/8/5K2/8/8 b - - 0 1",
    "8/8/8/3k3P/8/6K1/8/8 b - - 0 1",
    "8/8/8/1k6/8/5K2/7P/8 b - - 0 1",
    "5k2/8/8/8/P7/K7/8/8 b - - 0 1",
    "8/8/8/8/8/7P/2k5/7K b - - 0 1",
    "2k5/8/8/8/6KP/8/8/8 b - - 0 1",
    "3k4/8/P7/8/8/2K5/8/8 b - - 0 1",
    "8/8/4k2P/8/4K3/8/8/8 b - - 0 1"
   ]
  },
  {
   "id": "outside-passer",
   "group": "pawns",
   "name": "The outside passed pawn",
   "level": 1400,
   "goal": "win",
   "brief": "Use a far-away passed pawn as a decoy, then eat the pawns it leaves behind.",
   "method": [
    "A passed pawn far from the other pawns pulls the enemy king away to stop it.",
    "Push it at the right moment: while the enemy king chases it, your king walks to the other pawns and wins them.",
    "Keep your king central until the decoy has worked, and don't give up the outside pawn for nothing."
   ],
   "tip": "Push the outside pawn as a decoy, then use your king against the pawns on the other side.",
   "seeds": [
    "8/8/3k4/6p1/P2K2P1/8/8/8 w - - 0 1",
    "8/8/4k3/7p/1P2K2P/8/8/8 w - - 0 1",
    "8/5p2/3k4/8/P2K4/8/5P2/8 w - - 0 1",
    "8/6pp/8/3k4/8/3K4/P5PP/8 w - - 0 1",
    "8/8/6pp/4k3/8/P3K1PP/8/8 w - - 0 1",
    "8/8/1pk5/8/2K4P/1P6/8/8 w - - 0 1",
    "8/8/4pk2/P7/5K2/4P3/8/8 w - - 0 1",
    "8/1p6/2pk4/7P/3K4/2P5/1P6/8 w - - 0 1"
   ]
  },
  {
   "id": "queen-vs-pawn",
   "group": "queen",
   "name": "Queen against a pawn on the 7th",
   "level": 1400,
   "goal": "win",
   "brief": "Force the king in front of its own pawn, then bring your king one step closer.",
   "method": [
    "Against a centre or knight pawn on the 7th, the queen wins, but only with the right method.",
    "Use checks and pins to force the enemy king onto the promotion square, in front of its own pawn.",
    "That square is your free move: bring your king one step closer. Then repeat.",
    "When your king is close enough, win the pawn or mate."
   ],
   "tip": "Check or pin until the king blocks its own pawn, then use the free move to bring your king closer.",
   "seeds": [
    "7K/8/8/8/8/8/3pk3/Q7 w - - 0 1",
    "7K/6Q1/8/8/8/8/1pk5/8 w - - 0 1",
    "K7/8/8/8/8/8/4pk2/7Q w - - 0 1",
    "5Q1K/8/8/8/8/8/3p4/2k5 w - - 0 1",
    "Q6K/8/8/8/8/8/6pk/8 w - - 0 1",
    "8/K7/8/7Q/8/8/4p3/3k4 w - - 0 1",
    "1Q6/8/7K/8/8/8/6p1/5k2 w - - 0 1",
    "K6Q/8/8/8/8/8/3p4/4k3 w - - 0 1"
   ]
  },
  {
   "id": "stalemate-defence",
   "group": "queen",
   "name": "The stalemate defence",
   "level": 1400,
   "goal": "draw",
   "hold": 8,
   "brief": "With a bishop or rook pawn on the 7th, the corner saves you.",
   "method": [
    "A bishop pawn or rook pawn on the 7th can hold against a lone queen when the attacking king is far away.",
    "When you are checked, head for the corner next to your pawn.",
    "If the queen takes the pawn there, it is stalemate. If it doesn't, the pawn stays and the queen can never get time to bring its king."
   ],
   "tip": "Head for the corner: if the queen takes your pawn there, it is stalemate.",
   "seeds": [
    "7K/8/8/8/8/8/2p5/1k3Q2 b - - 0 1",
    "7K/8/8/8/8/8/p5Q1/1k6 b - - 0 1",
    "K7/8/8/8/8/8/5p2/2Q3k1 b - - 0 1",
    "K7/8/8/8/8/8/1Q5p/6k1 b - - 0 1",
    "7K/8/8/8/8/8/2p1Q3/1k6 b - - 0 1",
    "K7/8/8/8/8/8/3Q1p2/6k1 b - - 0 1"
   ]
  },
  {
   "id": "rook-vs-pawn",
   "group": "rook",
   "name": "Rook against pawn",
   "level": 1400,
   "goal": "win",
   "brief": "Count, cut the king off, and bring your own king in time.",
   "method": [
    "Count first: if your king can get in front of the pawn in time, it is an easy win.",
    "If not, use the rook to cut the enemy king off from its pawn along a rank or file.",
    "Bring your king toward the pawn while the rook keeps the cut. In this ending the kings decide."
   ],
   "tip": "Bring your king toward the pawn, and use the rook to cut off the enemy king.",
   "seeds": [
    "7R/K7/8/5p2/5k2/8/8/8 w - - 0 1",
    "7R/1K6/8/5p2/5k2/8/8/8 w - - 0 1",
    "7R/8/1K6/5p2/5k2/8/8/8 w - - 0 1",
    "7R/8/2K5/5p2/5k2/8/8/8 w - - 0 1",
    "7R/K7/8/4p3/4k3/8/8/8 w - - 0 1",
    "7R/1K6/8/4p3/4k3/8/8/8 w - - 0 1",
    "R7/6K1/8/2p5/2k5/8/8/8 w - - 0 1",
    "R7/5K2/8/2p5/2k5/8/8/8 w - - 0 1",
    "8/8/4k3/4p2R/8/8/8/K7 w - - 0 1",
    "8/8/4k3/4p2R/8/8/8/1K6 w - - 0 1",
    "8/8/4k3/4p2R/8/8/1K6/8 w - - 0 1",
    "8/8/3k4/3p3R/8/8/8/K7 w - - 0 1",
    "8/8/5k2/5p2/R7/8/8/1K6 w - - 0 1",
    "8/8/2k5/2p5/7R/8/8/6K1 w - - 0 1",
    "8/8/4K3/8/4kp2/8/8/7R w - - 0 1"
   ]
  },
  {
   "id": "philidor",
   "group": "rook",
   "name": "The Philidor defence",
   "level": 1400,
   "goal": "draw",
   "hold": 12,
   "brief": "Hold rook and pawn against rook with the third-rank defence.",
   "method": [
    "Put your king in front of the pawn and your rook on your third rank (the 6th rank when you are Black).",
    "Keep the rook on that rank: the attacking king can't come forward without running into checks.",
    "When the pawn steps onto your third rank, the king has lost its shelter: go to your back rank with the rook and check from behind."
   ],
   "tip": "Rook on your third rank until the pawn arrives there; then rook to the back and check from behind.",
   "seeds": [
    "4k3/R7/1r6/3KP3/8/8/8/8 b - - 0 1",
    "3k4/R7/7r/2KP4/8/8/8/8 b - - 0 1",
    "5k2/R7/2r5/4KP2/8/8/8/8 b - - 0 1",
    "2k5/7R/6r1/1KP5/8/8/8/8 b - - 0 1",
    "4k3/R7/1r2P3/3K4/8/8/8/8 b - - 0 1",
    "3k4/7R/r7/3PK3/8/8/8/8 b - - 0 1",
    "4k3/1R6/7r/4PK2/8/8/8/8 b - - 0 1",
    "3k4/7R/r2P4/2K5/8/8/8/8 b - - 0 1"
   ]
  },
  {
   "id": "lucena",
   "group": "rook",
   "name": "The Lucena position",
   "level": 1400,
   "goal": "win",
   "brief": "Win rook and pawn against rook by building a bridge.",
   "method": [
    "Your king sits in front of your pawn on the 7th and the enemy king is cut off. The problem is the side checks.",
    "Bring your rook to your 4th rank: that is the bridge.",
    "Step out with your king. When the checks come, walk toward your rook and block a check with it.",
    "If the enemy king is only one file away, first check it one more file away."
   ],
   "tip": "Rook to the 4th rank first, then step out with the king and block the checks with the rook.",
   "seeds": [
    "3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1",
    "1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1",
    "4K3/4P1k1/8/8/8/8/3r4/5R2 w - - 0 1",
    "2K5/2P1k3/8/8/8/8/1r6/3R4 w - - 0 1",
    "5K2/3k1P2/8/8/8/8/6r1/4R3 w - - 0 1",
    "6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1",
    "3K4/1k1P4/8/8/8/8/4r3/2R5 w - - 0 1",
    "4K3/2k1P3/8/8/8/8/5r2/3R4 w - - 0 1"
   ]
  },
  {
   "id": "wrong-bishop",
   "group": "minor",
   "name": "The wrong bishop",
   "level": 1400,
   "goal": "draw",
   "hold": 10,
   "brief": "Bishop and rook pawn can't win if you reach the corner the bishop doesn't control.",
   "method": [
    "A rook pawn plus a bishop that can't cover the promotion square is a draw if the defending king gets to that corner.",
    "Run for the corner in front of the pawn.",
    "Once you're in, don't come out: the only result left is stalemate or a draw."
   ],
   "tip": "Get to the corner the bishop can't cover, and stay there.",
   "seeds": [
    "8/8/5k2/8/P2B4/4K3/8/8 b - - 0 1",
    "8/8/4k3/8/7P/8/5K2/3B4 b - - 0 1",
    "8/8/3k4/7P/2B5/8/4K3/8 b - - 0 1",
    "8/8/8/5k2/8/P1K5/5B2/8 b - - 0 1",
    "8/8/8/3k4/8/5K1P/4B3/8 b - - 0 1"
   ]
  }
 ]
};
