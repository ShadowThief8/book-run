/*
  Book Run endgames
  -----------------
  Lessons in the order experts teach them (basic mates, king and pawn, pawn endgames, queen and rook
  endings, minor pieces). Each lesson has the method in a few lines and practice positions. "families" and "any" list the
  material balances of the Every endgame trainer: any material up to seven pieces, played from both sides.
    goal   "mate": checkmate. "win": mate, or promote a pawn and keep the win. "draw": hold for `hold` of your moves.
           "auto": each position says by itself (a win to keep, or a draw to hold).
    gen    a description of positions the app makes and checks with the tablebase (see egMakeFen in app.html). Lessons with
           seeds mix some made positions into each set; lessons without seeds use only made ones.
    demo   the example position shown on the lesson page.
    set    positions in a practice set (default 5).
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
   "id": "minor",
   "name": "Knights and bishops"
  },
  {
   "id": "rook",
   "name": "Rook endgames"
  },
  {
   "id": "queen",
   "name": "Queen endgames"
  }
 ],
 "lessons": [
  {
   "id": "queen-mate",
   "group": "mates",
   "name": "Queen mate",
   "level": 1000,
   "goal": "mate",
   "gen": {
    "me": "KQ",
    "op": "K",
    "want": "win",
    "at": {
     "op.K": {
      "rank": [
       3,
       6
      ],
      "file": [
       3,
       6
      ]
     },
     "me.Q": {
      "far": [
       "op.K",
       2
      ]
     },
     "me.K": {
      "far": [
       "op.K",
       3
      ]
     }
    },
    "long": true,
    "len": 13,
    "tries": 4
   },
   "brief": "Checkmate a lone king with your king and queen.",
   "method": [
    "Shrink the box: put your queen a knight's move away from the enemy king and follow it as it moves. Every queen move takes squares away.",
    "Once the king is stuck on the edge, stop chasing it with the queen and walk your own king over.",
    "Mate on the edge: the queen gives check right next to the king, protected by your king, or from a distance while your king covers the escape squares.",
    "Stalemate is the only way to spoil it: until the mating move, always leave the enemy king a square to go to."
   ],
   "tip": "Keep the queen a knight's move away, bring your king, and never leave the king without a move unless it is mate.",
   "seeds": [
    "1Q6/8/8/3k4/8/8/7K/8 w - - 0 1",
    "1Q6/K7/8/8/8/2k5/8/8 w - - 0 1",
    "8/8/5k2/8/8/8/3K2Q1/8 w - - 0 1",
    "8/8/7K/8/6Q1/3k4/8/8 w - - 0 1",
    "8/1Q6/8/8/3k4/8/K7/8 w - - 0 1",
    "8/8/8/5k2/8/2Q5/8/K7 w - - 0 1",
    "6K1/Q7/8/8/4k3/8/8/8 w - - 0 1",
    "8/1Q6/8/8/3k4/8/7K/8 w - - 0 1"
   ],
   "demo": "8/8/8/3k4/8/8/8/K5Q1 w - - 0 1"
  },
  {
   "id": "rook-mate",
   "group": "mates",
   "name": "Rook mate",
   "level": 1000,
   "goal": "mate",
   "gen": {
    "me": "KR",
    "op": "K",
    "want": "win",
    "at": {
     "op.K": {
      "rank": [
       3,
       6
      ],
      "file": [
       3,
       6
      ]
     },
     "me.R": {
      "far": [
       "op.K",
       2
      ]
     },
     "me.K": {
      "far": [
       "op.K",
       3
      ]
     }
    },
    "long": true,
    "len": 21,
    "tries": 4
   },
   "brief": "Checkmate a lone king with your king and rook.",
   "method": [
    "Cut the king off with your rook along a rank or file, and push it back one line at a time.",
    "Bring your king up until the kings face each other with one square between them. Then check with the rook: the enemy king has to step back a line.",
    "If the kings don't face each other, make a waiting move with the rook along the same line, keeping it far from the enemy king so it can't be attacked.",
    "On the edge, that same check, with the kings facing each other, is mate."
   ],
   "tip": "Rook cuts the king off, your king walks up to face it, then check. Wait with the rook when the kings don't face each other.",
   "seeds": [
    "8/K7/8/5k2/8/8/8/4R3 w - - 0 1",
    "6R1/8/6K1/8/8/4k3/8/8 w - - 0 1",
    "8/5R2/8/4k3/K7/8/8/8 w - - 0 1",
    "8/8/1K6/8/5k2/8/8/1R6 w - - 0 1",
    "8/7K/8/8/8/2k5/R7/8 w - - 0 1",
    "8/6R1/4k3/8/8/1K6/8/8 w - - 0 1",
    "8/8/8/2k5/8/8/6K1/5R2 w - - 0 1",
    "8/8/6K1/3k4/8/6R1/8/8 w - - 0 1",
    "8/8/8/8/3k4/8/8/1RK5 w - - 0 1",
    "8/8/3K4/8/8/3k4/8/1R6 w - - 0 1",
    "6R1/8/3k4/8/K7/8/8/8 w - - 0 1",
    "8/8/4k3/8/8/R7/4K3/8 w - - 0 1"
   ],
   "demo": "8/8/8/3k4/8/8/8/K5R1 w - - 0 1"
  },
  {
   "id": "two-bishops-mate",
   "group": "mates",
   "name": "Two bishops mate",
   "level": 1400,
   "goal": "mate",
   "set": 3,
   "brief": "Checkmate a lone king with two bishops.",
   "method": [
    "Two bishops work best side by side, on neighbouring diagonals: together they make a wall the king cannot cross.",
    "Use the wall to push the king toward an edge, and bring your own king up to take the squares next to it.",
    "On the edge, drive the king into a corner. The mate comes in the corner, with your king close by.",
    "As the king runs out of room, watch for stalemate: leave it a square until the mating check."
   ],
   "tip": "Bishops side by side make a wall; your king takes the squares they can't.",
   "demo": "8/8/3k4/8/8/8/8/2BBK3 w - - 0 1",
   "gen": {
    "me": "KBB",
    "op": "K",
    "want": "win",
    "at": {
     "op.K": {
      "rank": [
       3,
       6
      ],
      "file": [
       3,
       6
      ]
     },
     "me.B2": {
      "color": [
       "me.B1",
       "opposite"
      ]
     },
     "me.B1": {
      "far": [
       "op.K",
       2
      ]
     },
     "me.K": {
      "far": [
       "op.K",
       3
      ]
     }
    },
    "long": true,
    "len": 25,
    "tries": 4
   },
   "seeds": [
    "8/8/2B2K2/B7/2k5/8/8/8 w - - 0 1",
    "1B6/8/6B1/8/2k5/8/8/1K6 w - - 0 1",
    "8/8/5k2/8/8/B7/K7/3B4 w - - 0 1",
    "1B6/8/8/8/8/K2B1k2/8/8 w - - 0 1",
    "8/8/5B2/8/8/3k3B/K7/8 w - - 0 1",
    "8/8/8/8/7B/2k5/8/1B4K1 w - - 0 1",
    "8/8/8/8/5k2/2B5/8/3BK3 w - - 0 1",
    "8/B7/8/1B6/4k3/8/7K/8 w - - 0 1",
    "8/2B5/8/5k2/8/8/6B1/5K2 w - - 0 1",
    "8/7K/5B2/8/8/5k2/8/1B6 w - - 0 1",
    "8/8/2k5/6K1/2B5/8/8/2B5 w - - 0 1",
    "8/8/5B2/2k4B/8/8/8/K7 w - - 0 1"
   ]
  },
  {
   "id": "bishop-knight-mate",
   "group": "mates",
   "name": "Bishop and knight mate",
   "level": 1800,
   "goal": "mate",
   "set": 3,
   "brief": "The hardest basic mate: it only works in a corner of the bishop's color.",
   "method": [
    "Mate with bishop and knight is only possible in a corner of the same color as your bishop. First drive the king to an edge with all three pieces together.",
    "If the king runs to a corner of the other color, push it along the edge toward the right corner. The knight makes a W-shaped route while your bishop and king stop the king from going back.",
    "In the right corner, the bishop gives the last check while your knight and king cover the escape squares.",
    "You have 50 moves, and the best play needs up to 33, so every move should take squares away."
   ],
   "tip": "Drive the king to a corner of your bishop's color; the knight herds it along the edge.",
   "demo": "8/8/8/4k3/8/8/8/1BNK4 w - - 0 1",
   "gen": {
    "me": "KBN",
    "op": "K",
    "want": "win",
    "at": {
     "op.K": {
      "rank": [
       3,
       6
      ],
      "file": [
       3,
       6
      ]
     },
     "me.B": {
      "far": [
       "op.K",
       2
      ]
     },
     "me.N": {
      "far": [
       "op.K",
       2
      ]
     },
     "me.K": {
      "far": [
       "op.K",
       2
      ]
     }
    },
    "long": true,
    "len": 40,
    "tries": 4
   },
   "seeds": [
    "8/8/1N6/6B1/7K/3k4/8/8 w - - 0 1",
    "1K6/8/8/8/B7/5k2/8/N7 w - - 0 1",
    "1N6/B7/3k4/6K1/8/8/8/8 w - - 0 1",
    "N7/8/8/7B/5k2/8/8/K7 w - - 0 1",
    "8/8/1N3k2/8/2K5/8/7B/8 w - - 0 1",
    "1B6/8/8/8/3k4/8/N7/4K3 w - - 0 1",
    "8/8/6N1/8/4k1B1/8/4K3/8 w - - 0 1",
    "4B3/8/3k4/8/5K1N/8/8/8 w - - 0 1",
    "5B2/8/5N2/7K/8/2k5/8/8 w - - 0 1",
    "3K4/5N2/8/8/4k3/8/8/4B3 w - - 0 1",
    "2K5/8/5k2/2N5/8/8/5B2/8 w - - 0 1",
    "8/7N/8/5k2/3B4/8/K7/8 w - - 0 1"
   ]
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
   "id": "connected-pawns",
   "group": "kpk",
   "name": "Two pawns against a king",
   "level": 1200,
   "goal": "win",
   "brief": "Two pawns guard each other until your king arrives.",
   "method": [
    "Two pawns side by side can't be stopped for long: if the king takes one, the other runs.",
    "When the king attacks them, move the pawn that leaves them guarding each other diagonally, so the king can take neither.",
    "Bring your own king up, then push the pawns home together."
   ],
   "tip": "Keep the pawns guarding each other until your king arrives.",
   "gen": {
    "me": "KPP",
    "op": "K",
    "want": "win",
    "at": {
     "me.P1": {
      "rank": [
       3,
       6
      ]
     },
     "me.P2": {
      "pawn": [
       "me.P1",
       "connected"
      ]
     },
     "op.K": {
      "near": [
       "me.P1",
       2
      ]
     },
     "me.K": {
      "far": [
       "me.P1",
       4
      ]
     }
    },
    "good": 3,
    "len": 10,
    "tries": 16
   },
   "seeds": [
    "8/8/8/2kPP3/8/8/8/7K w - - 0 1",
    "8/7K/8/8/8/1PPk4/8/8 w - - 0 1",
    "8/5K2/8/8/8/3PP3/5k2/8 w - - 0 1",
    "8/8/2kPP3/8/8/8/8/K7 w - - 0 1",
    "8/8/6PP/5k2/8/8/8/7K w - - 0 1",
    "8/2K5/8/8/8/PP6/1k6/8 w - - 0 1",
    "8/8/8/1PP3K1/2k5/8/8/8 w - - 0 1",
    "K7/8/8/4PP2/5k2/8/8/8 w - - 0 1"
   ],
   "demo": "8/8/8/2kPP3/8/8/8/7K w - - 0 1"
  },
  {
   "id": "pawn-race",
   "group": "kpk",
   "name": "Pawn races",
   "level": 1200,
   "goal": "win",
   "brief": "Who promotes first, and what the new queen does next.",
   "method": [
    "Count the moves each pawn needs to promote. A pawn on its starting square can jump two.",
    "Queening first isn't enough if the other pawn queens right after: look for a promotion with check, or a new queen that covers the other pawn's queening square.",
    "Sometimes your king has to step into the square of the other pawn first, or get out of the way of its own pawn."
   ],
   "tip": "Count both races, and check what the new queen can do right away.",
   "gen": {
    "me": "KP",
    "op": "KP",
    "want": "win",
    "at": {
     "me.P": {
      "rank": [
       4,
       6
      ]
     },
     "op.P": {
      "rank": [
       3,
       5
      ],
      "pawn": [
       "me.P",
       "apart",
       3
      ]
     },
     "op.K": {
      "far": [
       "me.P",
       3
      ]
     },
     "me.K": {
      "far": [
       "op.P",
       3
      ]
     }
    },
    "passed": [
     "me.P",
     "op.P"
    ],
    "good": 3,
    "len": 8,
    "tries": 16
   },
   "seeds": [
    "8/8/4K3/p3P3/8/8/8/k7 w - - 0 1",
    "8/8/6P1/2p5/8/8/K1k5/8 w - - 0 1",
    "8/6K1/3P4/8/6p1/8/k7/8 w - - 0 1",
    "8/8/2k5/8/1p5P/8/8/1K6 w - - 0 1",
    "8/8/7k/6p1/2P5/8/8/6K1 w - - 0 1",
    "4k3/6K1/8/p6P/8/8/8/8 w - - 0 1",
    "8/8/2P4p/8/8/1k6/8/7K w - - 0 1",
    "8/8/1PK5/4k3/5p2/8/8/8 w - - 0 1"
   ],
   "demo": "8/8/2P4p/8/8/1k6/8/7K w - - 0 1"
  },
  {
   "id": "triangulation",
   "group": "kpk",
   "name": "Triangulation and zugzwang",
   "level": 1600,
   "goal": "win",
   "brief": "Lose a move with your king so the other side has to give way.",
   "method": [
    "Many pawn endings are mutual zugzwang: whoever has to move loses ground. If it were your opponent's move, you would win.",
    "Your king can hand over the move by walking a triangle of three squares, while the other king, with less room, can't copy it.",
    "Work out the squares where the kings face each other and who has to move there, then use the triangle to arrive with the opponent to move."
   ],
   "tip": "If only it were their move: walk a triangle with your king to hand them the move.",
   "gen": {
    "me": "KP",
    "op": "KP",
    "want": "win",
    "at": {
     "me.P": {
      "rank": [
       4,
       5
      ],
      "file": [
       2,
       7
      ]
     },
     "op.P": {
      "front": [
       "me.P",
       1,
       1
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       1
      ]
     },
     "me.K": {
      "near": [
       "op.P",
       1
      ]
     }
    },
    "good": 2,
    "len": 10,
    "tries": 12
   },
   "seeds": [
    "8/8/6K1/4p3/3kP3/8/8/8 w - - 0 1",
    "1k6/8/2p5/2P5/8/3K4/8/8 w - - 0 1",
    "8/7K/6p1/5kP1/8/8/8/8 w - - 0 1",
    "8/8/8/4K1p1/6Pk/8/8/8 w - - 0 1",
    "8/8/6K1/6p1/6Pk/8/8/8 w - - 0 1",
    "8/1K6/2p5/2Pk4/8/8/8/8 w - - 0 1",
    "8/6K1/6p1/5kP1/8/8/8/8 w - - 0 1",
    "8/8/K7/1p6/1Pk5/8/8/8 w - - 0 1"
   ],
   "demo": "8/8/6K1/4p3/3kP3/8/8/8 w - - 0 1"
  },
  {
   "id": "two-vs-one",
   "group": "pawns",
   "name": "Two pawns against one",
   "level": 1200,
   "goal": "win",
   "brief": "Turn an extra pawn into a passed pawn and win.",
   "method": [
    "An extra pawn usually wins, but only once it becomes a passed pawn with your king behind it.",
    "Push the pawn that has no enemy pawn in front of it, and keep your king close to the pawns.",
    "If the enemy king blocks your passed pawn, use it as a decoy and win the other pawn with your king."
   ],
   "tip": "Make a passed pawn, keep your king near, and use the decoy.",
   "gen": {
    "me": "KPP",
    "op": "KP",
    "want": "win",
    "at": {
     "me.P1": {
      "rank": [
       2,
       5
      ]
     },
     "me.P2": {
      "rank": [
       2,
       5
      ]
     },
     "op.P": {
      "rank": [
       2,
       6
      ]
     }
    },
    "good": 3,
    "len": 12,
    "tries": 16
   },
   "seeds": [
    "8/3k4/3p4/5P2/1K6/7P/8/8 w - - 0 1",
    "8/8/2k5/5p2/4P3/8/6KP/8 w - - 0 1",
    "8/8/8/2p2K1P/7P/8/k7/8 w - - 0 1",
    "8/8/8/8/2P3p1/2K5/3P4/3k4 w - - 0 1",
    "8/6k1/7p/3P4/2K5/3P4/8/8 w - - 0 1",
    "6K1/8/8/3P1p2/6k1/1P6/8/8 w - - 0 1",
    "8/4K3/p7/8/6P1/3P2k1/8/8 w - - 0 1",
    "8/8/3k4/3P4/4Pp2/8/8/2K5 w - - 0 1"
   ],
   "demo": "8/8/2k5/5p2/4P3/8/6KP/8 w - - 0 1"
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
   "id": "protected-passer",
   "group": "pawns",
   "name": "The protected passed pawn",
   "level": 1400,
   "goal": "win",
   "brief": "A protected passed pawn ties down the enemy king; your king goes after the rest.",
   "method": [
    "A passed pawn guarded by another pawn can't be won by the enemy king: the king can only stand in front of it.",
    "That ties the enemy king down, so your king is free to go after the other pawns.",
    "Don't hurry to push it. Use it as a weight on your opponent and win with your king."
   ],
   "tip": "The protected passer holds the enemy king; your king wins the rest.",
   "gen": {
    "me": "KPP",
    "op": "KPP",
    "want": "win",
    "at": {
     "me.P1": {
      "rank": [
       4,
       6
      ],
      "file": [
       2,
       7
      ]
     },
     "me.P2": {
      "pawn": [
       "me.P1",
       "protects"
      ]
     },
     "op.P1": {
      "pawn": [
       "me.P1",
       "apart",
       3
      ]
     },
     "op.P2": {
      "pawn": [
       "op.P1",
       "connected"
      ]
     },
     "op.K": {
      "near": [
       "me.P1",
       2
      ]
     }
    },
    "passed": [
     "me.P1"
    ],
    "good": 3,
    "len": 12,
    "tries": 16
   },
   "seeds": [
    "8/8/8/pp1P4/4P3/1K1k4/8/8 w - - 0 1",
    "2K5/8/6pp/8/4P3/4kP2/8/8 w - - 0 1",
    "8/4pp2/1Pk5/2P1K3/8/8/8/8 w - - 0 1",
    "8/8/3P4/2P1kpp1/8/8/8/K7 w - - 0 1",
    "6K1/8/3P4/1pk1P3/p7/8/8/8 w - - 0 1",
    "8/5pp1/8/8/2P5/3Pk3/8/1K6 w - - 0 1",
    "K7/6p1/7p/8/2P5/3P4/3k4/8 w - - 0 1",
    "8/1K6/8/pp4P1/5k1P/8/8/8 w - - 0 1"
   ],
   "demo": "2K5/8/6pp/8/4P3/4kP2/8/8 w - - 0 1"
  },
  {
   "id": "knight-pawn-vs-king",
   "group": "minor",
   "name": "Knight and pawn against king",
   "level": 1200,
   "goal": "win",
   "brief": "Win with knight and pawn: guard the pawn and clear its path.",
   "method": [
    "The lone king can only try to win the pawn or stand in front of it. Keep the pawn guarded, by the knight or your king.",
    "Bring your king in front of the pawn to clear its path, then push.",
    "With a rook pawn on the 7th and the enemy king in the corner, look out for stalemate."
   ],
   "tip": "Keep the pawn guarded and your king in front of it.",
   "gen": {
    "me": "KNP",
    "op": "K",
    "want": "win",
    "at": {
     "me.P": {
      "rank": [
       4,
       7
      ]
     },
     "op.K": {
      "near": [
       "me.P",
       2
      ]
     }
    },
    "good": 3,
    "len": 10,
    "tries": 16
   },
   "seeds": [
    "8/K7/8/8/P7/1k6/8/7N w - - 0 1",
    "8/2k5/4P3/8/8/8/1K6/6N1 w - - 0 1",
    "8/6P1/6k1/8/3K4/N7/8/8 w - - 0 1",
    "8/5k2/8/6P1/8/K7/8/7N w - - 0 1",
    "1K6/8/P7/1k6/8/4N3/8/8 w - - 0 1",
    "K7/4P3/4Nk2/8/8/8/8/8 w - - 0 1",
    "1N6/8/8/6P1/6k1/8/7K/8 w - - 0 1",
    "8/8/8/4k3/4P3/2K5/8/2N5 w - - 0 1"
   ],
   "demo": "8/K7/8/8/P7/1k6/8/7N w - - 0 1"
  },
  {
   "id": "knight-vs-pawn",
   "group": "minor",
   "name": "Knight against pawn",
   "level": 1400,
   "goal": "draw",
   "hold": 10,
   "brief": "A knight stops a pawn from in front of it, using checks to win time.",
   "method": [
    "The knight's best place is in front of the pawn, on its path, where the king can't easily chase it away.",
    "If the knight can't get there in time, give checks to win the moves it needs.",
    "A rook pawn on the 7th is the hardest case: the knight has few squares near the corner, so bring your king as well."
   ],
   "tip": "Get the knight in front of the pawn, or check to win the time to get there.",
   "gen": {
    "me": "KN",
    "op": "KP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       4,
       6
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       3
      ]
     },
     "me.K": {
      "far": [
       "op.P",
       3
      ]
     }
    },
    "good": 2,
    "tries": 16
   },
   "seeds": [
    "8/8/8/3K4/8/4N2p/8/4k3 w - - 0 1",
    "8/4K3/4N3/8/7p/8/5k2/8 w - - 0 1",
    "8/8/8/K3N3/4k2p/8/8/8 w - - 0 1",
    "7K/8/3k4/8/8/1p6/8/4N3 w - - 0 1",
    "3K4/8/8/8/8/3k2p1/7N/8 w - - 0 1",
    "8/8/N3K3/8/8/2p5/8/3k4 w - - 0 1",
    "8/8/8/8/8/3p4/N1k5/K7 w - - 0 1",
    "8/8/8/3p4/8/8/Nk6/7K w - - 0 1"
   ],
   "demo": "8/4K3/4N3/8/7p/8/5k2/8 w - - 0 1"
  },
  {
   "id": "bishop-vs-pawns",
   "group": "minor",
   "name": "Bishop against two pawns",
   "level": 1400,
   "goal": "draw",
   "hold": 10,
   "brief": "Stop two pawns with bishop and king.",
   "method": [
    "A bishop stops a pawn from far away by controlling a square in front of it.",
    "Two connected pawns get dangerous on the 6th rank. Keep your bishop on the diagonal they must cross and bring your king in front of them.",
    "If you can, win one pawn with the bishop; the other is then easy to stop."
   ],
   "tip": "Bishop on the pawns' path, king in front of them.",
   "gen": {
    "me": "KB",
    "op": "KPP",
    "want": "draw",
    "at": {
     "op.P1": {
      "rank": [
       4,
       6
      ]
     },
     "op.P2": {
      "pawn": [
       "op.P1",
       "connected"
      ]
     },
     "op.K": {
      "near": [
       "op.P1",
       2
      ]
     },
     "me.K": {
      "near": [
       "op.P1",
       3
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "8/8/8/8/6p1/5k1p/8/5KB1 w - - 0 1",
    "7K/8/5p2/6p1/5k2/8/2B5/8 w - - 0 1",
    "8/8/4B3/2K5/kp6/p7/8/8 w - - 0 1",
    "8/8/8/6k1/3K4/5pp1/8/6B1 w - - 0 1",
    "8/8/8/B6k/8/5p2/4p3/7K w - - 0 1",
    "8/7B/8/8/6k1/6pp/8/4K3 w - - 0 1",
    "8/8/8/8/4k3/1Bp5/1p3K2/8 w - - 0 1"
   ],
   "demo": "8/8/8/6k1/3K4/5pp1/8/6B1 w - - 0 1"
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
  },
  {
   "id": "opposite-bishops",
   "group": "minor",
   "name": "Opposite-colored bishops",
   "level": 1400,
   "goal": "draw",
   "hold": 10,
   "brief": "A bishop of the other color holds even two pawns behind a blockade.",
   "method": [
    "With bishops of opposite colors, set up a blockade: your king in front of the pawns, your bishop on the diagonal they must cross.",
    "Put your king on a square of your bishop's color, where the enemy bishop can never attack it.",
    "Two connected pawns are usually a draw; two pawns far apart (with two files between them) usually win, so stop them early."
   ],
   "tip": "King in front of the pawns, bishop on their path: a fortress.",
   "gen": {
    "me": "KB",
    "op": "KBPP",
    "want": "draw",
    "at": {
     "op.P1": {
      "rank": [
       4,
       6
      ]
     },
     "op.P2": {
      "pawn": [
       "op.P1",
       "connected"
      ]
     },
     "op.K": {
      "near": [
       "op.P1",
       2
      ]
     },
     "op.B": {
      "color": [
       "me.B",
       "opposite"
      ]
     },
     "me.K": {
      "near": [
       "op.P1",
       2
      ]
     }
    },
    "good": 2,
    "tries": 16
   },
   "seeds": [
    "K7/5b2/8/5kB1/7p/6p1/8/8 w - - 0 1",
    "8/8/7B/4k3/8/3pp3/2b5/K7 w - - 0 1",
    "6b1/8/8/2K5/5pp1/8/6k1/2B5 w - - 0 1",
    "8/8/8/8/2b5/ppk5/7B/2K5 w - - 0 1",
    "8/8/4k3/4p2b/4Kp1B/8/8/8 w - - 0 1",
    "7b/8/5k2/3p3B/4p3/4K3/8/8 w - - 0 1",
    "8/3k4/1B6/4p3/5p2/3K4/8/3b4 w - - 0 1",
    "8/8/K7/2B5/pp6/k6b/8/8 w - - 0 1"
   ],
   "demo": "8/8/7B/4k3/8/3pp3/2b5/K7 w - - 0 1"
  },
  {
   "id": "bishop-vs-knight-pawn",
   "group": "minor",
   "name": "Bishop against knight and pawn",
   "level": 1400,
   "goal": "draw",
   "hold": 10,
   "brief": "A bishop holds by controlling one square in front of the pawn.",
   "method": [
    "A bishop can stop a pawn on its own: it only needs to control one square of the pawn's path.",
    "Keep the bishop on a diagonal through the pawn's path, where the knight can't block it or chase it away.",
    "If you can, give up the bishop for the pawn: king against knight is a draw."
   ],
   "tip": "Control a square in the pawn's path from far away.",
   "gen": {
    "me": "KB",
    "op": "KNP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       4,
       6
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       2
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "8/8/8/8/p7/8/1k1n3B/7K w - - 0 1",
    "8/1B6/3n4/p7/8/1k4K1/8/8 w - - 0 1",
    "8/8/8/5p2/4k3/1K6/5n2/3B4 w - - 0 1",
    "8/4B3/8/7k/8/6p1/1K6/4n3 w - - 0 1",
    "8/2n5/2B5/8/2k5/p7/3K4/8 w - - 0 1",
    "3K4/8/8/1p6/3k4/8/7B/3n4 w - - 0 1",
    "1K6/8/8/8/2k5/4p1nB/8/8 w - - 0 1",
    "6K1/n7/3B4/8/8/7p/8/7k w - - 0 1"
   ],
   "demo": "8/8/8/8/p7/8/1k1n3B/7K w - - 0 1"
  },
  {
   "id": "same-color-bishops",
   "group": "minor",
   "name": "Bishop and pawn against bishop",
   "level": 1600,
   "goal": "draw",
   "hold": 10,
   "brief": "With bishops of the same color, hold the draw by controlling the pawn's path.",
   "method": [
    "With bishops of the same color, your king in front of the pawn is an easy draw: get it there if you can.",
    "If your king is cut off, your bishop has to control the pawn's path from a long diagonal, where the other bishop can't block it off.",
    "Watch for the other bishop cutting your diagonal; switch to the other diagonal through the same square in time."
   ],
   "tip": "King in front of the pawn, or bishop on a long diagonal through its path.",
   "gen": {
    "me": "KB",
    "op": "KBP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       4,
       6
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       2
      ]
     },
     "op.B": {
      "color": [
       "me.B",
       "same"
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "B7/8/5k2/8/4b1p1/8/8/5K2 w - - 0 1",
    "6K1/8/8/8/5p2/8/1b4k1/4B3 w - - 0 1",
    "7b/B7/2K5/6kp/8/8/8/8 w - - 0 1",
    "8/8/8/8/2p5/1b6/1k1KB3/8 w - - 0 1",
    "8/8/8/8/6k1/2BK1p2/7b/8 w - - 0 1",
    "8/7b/4K2k/1B5p/8/8/8/8 w - - 0 1",
    "8/8/2K5/8/4kp2/8/b3B3/8 w - - 0 1",
    "2b5/8/8/2p5/3k4/8/8/K4B2 w - - 0 1"
   ],
   "demo": "6K1/8/8/8/5p2/8/1b4k1/4B3 w - - 0 1"
  },
  {
   "id": "knight-vs-bishop-pawn",
   "group": "minor",
   "name": "Knight against bishop and pawn",
   "level": 1600,
   "goal": "draw",
   "hold": 10,
   "brief": "Blockade the pawn with your knight and bring your king.",
   "method": [
    "A knight is a good blocker: put it on the square in front of the pawn, where the bishop can't chase it if it stands on the other color.",
    "Bring your king to the pawn's path as fast as you can; the knight alone can be driven away.",
    "Avoid the edge of the board, where the knight has few squares and can be trapped."
   ],
   "tip": "Knight in front of the pawn, king on its way.",
   "gen": {
    "me": "KN",
    "op": "KBP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       4,
       6
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       2
      ]
     },
     "me.K": {
      "near": [
       "op.P",
       3
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "8/6K1/4k3/8/5p2/4b3/2N5/8 w - - 0 1",
    "8/8/8/2b5/2K3pN/7k/8/8 w - - 0 1",
    "8/5K2/8/8/b2pk3/8/6N1/8 w - - 0 1",
    "b7/8/8/5KNk/8/6p1/8/8 w - - 0 1",
    "8/8/8/4K3/7p/7N/2b4k/8 w - - 0 1",
    "8/8/2b5/8/6p1/N7/7k/5K2 w - - 0 1",
    "8/8/4K3/7p/b3N3/5k2/8/8 w - - 0 1",
    "8/3K4/8/3N4/6pk/8/8/b7 w - - 0 1"
   ],
   "demo": "8/8/8/2b5/2K3pN/7k/8/8 w - - 0 1"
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
   "id": "rook-two-pawns-vs-rook",
   "group": "rook",
   "name": "Rook and two pawns against rook",
   "level": 1400,
   "goal": "win",
   "brief": "Two extra pawns usually win: advance them with your king.",
   "method": [
    "Rook and two connected pawns against a rook is usually a win.",
    "Keep your rook active and your king in front of the pawns; push them together so each guards the other.",
    "Don't let the enemy rook check you forever: hide your king in front of the pawns."
   ],
   "tip": "King in front, pawns together, rook active.",
   "gen": {
    "me": "KRPP",
    "op": "KR",
    "want": "win",
    "at": {
     "me.P1": {
      "rank": [
       3,
       6
      ]
     },
     "me.P2": {
      "pawn": [
       "me.P1",
       "connected"
      ]
     }
    },
    "good": 8,
    "len": 12,
    "tries": 16
   },
   "seeds": [
    "8/8/8/8/PPk5/3r4/K7/7R w - - 0 1",
    "8/3R4/8/2P5/1P6/2k4r/4K3/8 w - - 0 1",
    "7K/4k3/5R2/8/r7/4PP2/8/8 w - - 0 1",
    "8/8/8/PP6/k7/2r5/5R2/5K2 w - - 0 1",
    "k7/2r5/8/8/PP6/8/6KR/8 w - - 0 1",
    "6k1/5r2/8/6P1/7P/2K5/8/2R5 w - - 0 1",
    "6K1/8/5PR1/4k1P1/8/5r2/8/8 w - - 0 1"
   ],
   "demo": "7K/4k3/5R2/8/r7/4PP2/8/8 w - - 0 1"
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
   "id": "rook-vs-two-pawns",
   "group": "rook",
   "name": "Rook against two pawns",
   "level": 1600,
   "goal": "win",
   "brief": "Rook against two connected pawns: the kings decide.",
   "method": [
    "Two connected pawns on the 6th rank can beat a rook if their king is near and yours is far. Count first.",
    "With your king in front of the pawns the rook wins easily: attack them from behind or the side and pick them off.",
    "Use the rook to stop the pawns from a distance, on the rank in front of them, while your king comes back."
   ],
   "tip": "Stop the pawns from a distance, and bring your king in front of them.",
   "gen": {
    "me": "KR",
    "op": "KPP",
    "want": "win",
    "at": {
     "op.P1": {
      "rank": [
       3,
       5
      ]
     },
     "op.P2": {
      "pawn": [
       "op.P1",
       "connected"
      ]
     },
     "op.K": {
      "near": [
       "op.P1",
       2
      ]
     },
     "me.K": {
      "near": [
       "op.P1",
       4
      ]
     }
    },
    "good": 3,
    "len": 10,
    "tries": 16
   },
   "seeds": [
    "8/1k4K1/8/1p1R4/2p5/8/8/8 w - - 0 1",
    "8/8/2R5/5K2/6pk/5p2/8/8 w - - 0 1",
    "8/2K5/2R5/1pp5/2k5/8/8/8 w - - 0 1",
    "8/8/7R/1k1K4/p7/1p6/8/8 w - - 0 1",
    "8/8/8/6k1/6p1/7p/8/R1K5 w - - 0 1",
    "8/8/8/5p1K/4k1pR/8/8/8 w - - 0 1",
    "8/8/8/1p6/p5R1/1k1K4/8/8 w - - 0 1",
    "8/4R3/8/8/1pp5/8/k7/5K2 w - - 0 1"
   ],
   "demo": "8/1k4K1/8/1p1R4/2p5/8/8/8 w - - 0 1"
  },
  {
   "id": "pawns-vs-rook",
   "group": "rook",
   "name": "Two pawns against a rook",
   "level": 1600,
   "goal": "win",
   "brief": "Connected pawns on the 6th can beat a rook.",
   "method": [
    "Two connected pawns on the 6th rank promote one of them if the rook alone has to stop them.",
    "Advance them together. When the rook attacks one, push the other or guard it with your king.",
    "Keep your king near the pawns; when the rook checks, step toward it so the checks run out."
   ],
   "tip": "Advance the pawns together and keep your king close.",
   "gen": {
    "me": "KPP",
    "op": "KR",
    "want": "win",
    "at": {
     "me.P1": {
      "rank": [
       5,
       7
      ]
     },
     "me.P2": {
      "pawn": [
       "me.P1",
       "connected"
      ]
     },
     "me.K": {
      "near": [
       "me.P1",
       2
      ]
     }
    },
    "good": 4,
    "len": 6,
    "tries": 16
   },
   "seeds": [
    "8/8/KP6/2P3r1/8/8/1k6/8 w - - 0 1",
    "8/8/7K/6PP/8/4k3/8/5r2 w - - 0 1",
    "k7/8/7K/7P/2r3P1/8/8/8 w - - 0 1",
    "3K4/8/2P5/3Pr3/8/8/8/5k2 w - - 0 1",
    "5K2/8/3P4/2P5/k7/2r5/8/8 w - - 0 1",
    "8/4k3/1P6/P7/2K5/8/6r1/8 w - - 0 1",
    "8/7K/7P/6P1/8/r7/8/7k w - - 0 1",
    "1K6/P7/kP6/8/8/8/8/1r6 w - - 0 1"
   ],
   "demo": "8/8/7K/6PP/8/4k3/8/5r2 w - - 0 1"
  },
  {
   "id": "cut-off-king",
   "group": "rook",
   "name": "Cutting off the king",
   "level": 1600,
   "goal": "win",
   "brief": "Cut the defending king off from the pawn, then bring the pawn home.",
   "method": [
    "With rook and pawn against rook, cutting the defending king off from the pawn along a file is often enough to win.",
    "Cut off by one file it is often a draw; by two files or more the pawn usually wins.",
    "Advance with your king in front of the pawn, and build the Lucena position when the pawn reaches the 7th."
   ],
   "tip": "Keep the king cut off, king in front of the pawn, then build the bridge.",
   "gen": {
    "me": "KRP",
    "op": "KR",
    "want": "win",
    "at": {
     "me.P": {
      "rank": [
       3,
       5
      ],
      "file": [
       3,
       6
      ]
     },
     "me.K": {
      "near": [
       "me.P",
       2
      ]
     },
     "op.K": {
      "far": [
       "me.P",
       3
      ]
     }
    },
    "good": 5,
    "len": 12,
    "tries": 16
   },
   "seeds": [
    "5r2/6k1/1R6/3P4/8/3K4/8/8 w - - 0 1",
    "6R1/8/8/8/1k1r1P2/8/4K3/8 w - - 0 1",
    "4R3/3K4/5r2/k4P2/8/8/8/8 w - - 0 1",
    "8/8/8/2r1R2K/1k6/5P2/8/8 w - - 0 1",
    "8/2r5/8/K6k/8/2P5/8/3R4 w - - 0 1",
    "3r4/8/8/3P4/8/1RK5/6k1/8 w - - 0 1",
    "8/4K3/8/2P5/8/7r/1k6/2R5 w - - 0 1",
    "8/6k1/8/2K5/1R6/2P2r2/8/8 w - - 0 1"
   ],
   "demo": "5r2/6k1/1R6/3P4/8/3K4/8/8 w - - 0 1"
  },
  {
   "id": "back-rank-defence",
   "group": "rook",
   "name": "The back-rank defence",
   "level": 1600,
   "goal": "draw",
   "hold": 12,
   "brief": "Defending on the back rank holds only against knight and rook pawns.",
   "method": [
    "With your king on the queening square and your rook on the back rank, you can only wait.",
    "Against a knight pawn or a rook pawn this holds: the attacker's rook has no room to check you from the short side.",
    "Against a center or bishop pawn it loses, so there you need the Philidor defence instead."
   ],
   "tip": "King in front of the pawn, rook on the back rank, and wait.",
   "gen": {
    "me": "KR",
    "op": "KRP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       5,
       6
      ],
      "file": [
       2,
       2
      ]
     },
     "me.K": {
      "front": [
       "op.P",
       2,
       3
      ]
     },
     "me.R": {
      "rank": [
       1,
       1
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       2
      ]
     }
    },
    "good": 4,
    "tries": 16
   },
   "seeds": [
    "8/8/3r4/8/2k5/1p6/8/RK6 w - - 0 1",
    "8/8/8/3r4/8/kp6/8/1K5R w - - 0 1",
    "8/8/8/3k4/7r/1p6/8/1KR5 w - - 0 1",
    "8/8/7r/8/8/1p1k4/8/1KR5 w - - 0 1",
    "8/8/8/8/1k1r4/1p6/8/1KR5 w - - 0 1",
    "8/8/8/2k5/8/1p3r2/8/1K1R4 w - - 0 1",
    "8/8/8/1k6/rp6/8/1K6/R7 w - - 0 1"
   ],
   "demo": "8/8/8/3r4/8/kp6/8/1K5R w - - 0 1"
  },
  {
   "id": "rook-vs-bishop",
   "group": "rook",
   "name": "Rook against bishop",
   "level": 1600,
   "goal": "draw",
   "hold": 12,
   "brief": "Usually a draw, if your king goes to the right corner.",
   "method": [
    "Rook against bishop is a draw if the defending king reaches a corner of the opposite color to its bishop.",
    "In a corner of the bishop's own color the defender can be mated, so stay out of it.",
    "Keep the bishop close to your king, and never let it be pinned or forked."
   ],
   "tip": "Head for the corner your bishop doesn't cover, and keep the bishop near.",
   "gen": {
    "me": "KB",
    "op": "KR",
    "want": "draw",
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "8/8/8/8/KBr5/8/1k6/8 w - - 0 1",
    "6B1/8/3r4/1k6/8/8/7K/8 w - - 0 1",
    "8/K7/6kB/8/8/5r2/8/8 w - - 0 1",
    "8/8/K7/8/1k6/3r4/8/B7 w - - 0 1",
    "8/8/6k1/8/8/4K3/1B5r/8 w - - 0 1",
    "8/8/8/6r1/4K3/6k1/8/1B6 w - - 0 1",
    "7k/r7/6K1/8/8/8/8/7B w - - 0 1",
    "2BK4/6rk/8/8/8/8/8/8 w - - 0 1"
   ],
   "demo": "6B1/8/3r4/1k6/8/8/7K/8 w - - 0 1"
  },
  {
   "id": "rook-vs-knight",
   "group": "rook",
   "name": "Rook against knight",
   "level": 1600,
   "goal": "draw",
   "hold": 12,
   "brief": "A draw if the knight stays next to its king.",
   "method": [
    "Rook against knight is usually a draw, as long as the knight stays close to its king.",
    "A knight cut off from its king can be trapped and won: bring it back next to the king.",
    "Keep your king away from the corners, where rook and king can make mating threats."
   ],
   "tip": "Knight next to the king, king away from the corners.",
   "gen": {
    "me": "KN",
    "op": "KR",
    "want": "draw",
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "8/Nk3K2/8/8/8/6r1/8/8 w - - 0 1",
    "5N2/8/8/6k1/8/1r6/6K1/8 w - - 0 1",
    "8/N7/6K1/8/8/r7/8/k7 w - - 0 1",
    "3K4/8/8/8/8/8/1N3r1k/8 w - - 0 1",
    "3r4/6N1/8/6k1/8/K7/8/8 w - - 0 1",
    "8/5K2/8/3k4/8/8/1r4N1/8 w - - 0 1",
    "8/3r4/8/4K3/8/8/3k4/4N3 w - - 0 1",
    "8/2N5/8/2k5/1r6/4K3/8/8 w - - 0 1"
   ],
   "demo": "5N2/8/8/6k1/8/1r6/6K1/8 w - - 0 1"
  },
  {
   "id": "long-side-defence",
   "group": "rook",
   "name": "Checking from the long side",
   "level": 1800,
   "goal": "draw",
   "hold": 12,
   "brief": "When your king is pushed to the short side, check from the long side.",
   "method": [
    "If your king is cut off on one side of the pawn, put your rook on the other side, the long side, with at least three files between it and the pawn.",
    "From far away the rook gives checks the attacking king can't escape by walking up to the rook.",
    "When the king comes toward your rook, switch to checks from behind or from the front."
   ],
   "tip": "King on the short side, rook on the long side, checks from far away.",
   "gen": {
    "me": "KR",
    "op": "KRP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       5,
       6
      ],
      "file": [
       3,
       6
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       1
      ]
     },
     "me.K": {
      "near": [
       "op.P",
       2
      ]
     },
     "me.R": {
      "far": [
       "op.P",
       3
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "8/1r2R3/8/8/8/2kp2K1/8/8 w - - 0 1",
    "8/8/8/8/2r1k3/3p3R/8/5K2 w - - 0 1",
    "r7/8/8/8/1R6/5p2/5k1K/8 w - - 0 1",
    "8/8/8/8/8/4p3/3k2K1/R2r4 w - - 0 1",
    "8/8/7R/8/2k5/K1p5/8/3r4 w - - 0 1",
    "8/2r5/8/8/1kpK4/8/8/3R4 w - - 0 1",
    "8/8/8/2R5/4k3/5p1K/8/6r1 w - - 0 1",
    "8/8/8/2r5/2pk4/8/4K3/1R6 w - - 0 1"
   ],
   "demo": "8/1r2R3/8/8/8/2kp2K1/8/8 w - - 0 1"
  },
  {
   "id": "vancura",
   "group": "rook",
   "name": "The Vancura defence",
   "level": 1800,
   "goal": "draw",
   "hold": 12,
   "brief": "Rook pawn with the rook in front of it: attack the pawn from the side.",
   "method": [
    "When the attacker's rook stands in front of a rook pawn on the 6th, put your rook on the same rank, attacking the pawn from the side.",
    "Your rook ties the enemy rook to the pawn and checks the king from behind if it comes out. Keep your king near the other corner.",
    "If the pawn goes to the 7th, your rook goes behind it, and the draw is easy."
   ],
   "tip": "Attack the pawn from the side, and check the king from behind if it walks out.",
   "gen": {
    "me": "KR",
    "op": "KRP",
    "want": "draw",
    "order": [
     "op.P",
     "op.R",
     "op.K",
     "me.K",
     "me.R"
    ],
    "at": {
     "op.P": {
      "file": [
       1,
       1
      ],
      "rank": [
       5,
       6
      ]
     },
     "op.R": {
      "front": [
       "op.P",
       1,
       2
      ]
     },
     "op.K": {
      "far": [
       "op.P",
       3
      ]
     },
     "me.K": {
      "file": [
       6,
       8
      ],
      "rank": [
       1,
       2
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "3R4/8/8/8/8/p5k1/r7/6K1 w - - 0 1",
    "8/8/6R1/8/p7/r7/3k4/6K1 w - - 0 1",
    "8/5k2/6R1/8/8/p7/r7/5K2 w - - 0 1",
    "8/8/7R/3k4/8/p7/r7/6K1 w - - 0 1",
    "8/8/8/8/p2R4/5k2/r7/5K2 w - - 0 1",
    "8/8/3R4/8/8/p7/r7/5k1K w - - 0 1",
    "8/2R5/8/4k3/p7/r7/7K/8 w - - 0 1",
    "8/8/8/4k3/p7/r7/2R3K1/8 w - - 0 1"
   ],
   "demo": "8/8/6R1/8/p7/r7/3k4/6K1 w - - 0 1"
  },
  {
   "id": "rook-bishop-vs-rook",
   "group": "rook",
   "name": "Rook and bishop against rook",
   "level": 2000,
   "goal": "draw",
   "hold": 15,
   "set": 3,
   "brief": "A draw in theory, very hard in practice: defend on the second rank.",
   "method": [
    "Rook and bishop against rook is a draw with correct defence, but it is one of the hardest endings to hold over the board.",
    "Keep your king away from the edge if you can. On the edge, defend with your rook on your second rank, cutting off the attacking king.",
    "Watch for checks that win your rook (skewers) and for mates on the back rank: every move has to be exact."
   ],
   "tip": "Stay off the edge; on the edge, rook on your second rank.",
   "gen": {
    "me": "KR",
    "op": "KRB",
    "want": "draw",
    "good": 5,
    "tries": 16
   },
   "seeds": [
    "2K5/r7/2k5/8/8/8/8/b4R2 w - - 0 1",
    "3R4/1rk5/8/8/8/8/K1b5/8 w - - 0 1",
    "8/8/1rR5/8/K7/8/5bk1/8 w - - 0 1",
    "8/8/7k/6R1/8/1r6/2b5/K7 w - - 0 1",
    "8/5r2/8/3k4/8/8/1b6/4R1K1 w - - 0 1",
    "b7/8/8/4K3/k7/3R1r2/8/8 w - - 0 1"
   ],
   "demo": "3R4/1rk5/8/8/8/8/K1b5/8 w - - 0 1"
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
   "id": "queen-vs-rook",
   "group": "queen",
   "name": "Queen against rook",
   "level": 1800,
   "goal": "win",
   "set": 3,
   "brief": "The queen wins: separate the rook from its king.",
   "method": [
    "Queen against rook is a win, but it takes technique: drive the king to the edge with queen and king together.",
    "Reach the Philidor position: the defending king on the edge with the rook beside it, your king and queen close by.",
    "Use zugzwang to force the rook away from its king, then win it with a fork: a check that also attacks the rook."
   ],
   "tip": "Edge, Philidor position, zugzwang, fork.",
   "gen": {
    "me": "KQ",
    "op": "KR",
    "want": "win",
    "at": {
     "op.K": {
      "rank": [
       2,
       7
      ],
      "file": [
       2,
       7
      ]
     },
     "op.R": {
      "near": [
       "op.K",
       1
      ]
     }
    },
    "long": true,
    "len": 24,
    "tries": 6
   },
   "seeds": [
    "8/8/8/8/2Q5/8/rk6/6K1 w - - 0 1",
    "8/8/8/4Q3/2K5/8/3k4/3r4 w - - 0 1",
    "8/7K/8/2kr4/5Q2/8/8/8 w - - 0 1",
    "8/8/8/8/7K/8/3kr3/1Q6 w - - 0 1",
    "8/3K4/Q7/8/8/8/2k5/2r5 w - - 0 1",
    "8/K7/8/4k3/5r2/8/8/6Q1 w - - 0 1",
    "2K5/8/8/8/5r2/5k2/3Q4/8 w - - 0 1",
    "8/8/8/1Q1r4/4k3/8/4K3/8 w - - 0 1",
    "8/4Q3/8/5r2/5k2/8/3K4/8 w - - 0 1",
    "8/1Qr5/3k4/6K1/8/8/8/8 w - - 0 1"
   ],
   "demo": "8/1Qr5/3k4/6K1/8/8/8/8 w - - 0 1"
  },
  {
   "id": "queen-pawn-vs-queen",
   "group": "queen",
   "name": "Queen and pawn against queen",
   "level": 2000,
   "goal": "draw",
   "hold": 10,
   "brief": "Defend with checks: a queen can often check forever.",
   "method": [
    "With queen against queen and pawn, your queen's checks are your main weapon: perpetual check saves many of these.",
    "Check from far away and from as many directions as possible, so the king can't hide.",
    "If the checks stop, put your queen in front of the pawn, and watch for checks that win your queen."
   ],
   "tip": "Check, check, check, from far away.",
   "gen": {
    "me": "KQ",
    "op": "KQP",
    "want": "draw",
    "at": {
     "op.P": {
      "rank": [
       6,
       7
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       2
      ]
     }
    },
    "good": 3,
    "tries": 16
   },
   "seeds": [
    "7q/8/8/8/K7/8/4p1k1/2Q5 w - - 0 1",
    "4Q3/8/2K5/8/8/2p1q3/8/1k6 w - - 0 1",
    "8/8/Q7/7K/8/3q2k1/5p2/8 w - - 0 1",
    "8/8/8/8/8/1qQ5/p5K1/1k6 w - - 0 1",
    "7q/8/2Q5/8/5k2/5p2/8/1K6 w - - 0 1",
    "Q7/8/8/4q3/7K/p7/k7/8 w - - 0 1",
    "8/4q3/2Q5/8/8/8/K1p5/3k4 w - - 0 1",
    "8/1K6/8/8/6k1/1Q3p2/6q1/8 w - - 0 1"
   ],
   "demo": "8/8/8/8/8/1qQ5/p5K1/1k6 w - - 0 1"
  }
 ],
 "families": [
  {
   "id": "pawn",
   "name": "Pawn endgames",
   "tip": "King first, count the moves, and use the opposition.",
   "method": [
    "Your king is a fighting piece in the endgame: bring it to the pawns first.",
    "Count moves before you push: the square of the pawn, key squares and the opposition decide most pawn endings.",
    "Make a passed pawn where the enemy king is far away, use it to pull the king aside, then win the rest."
   ]
  },
  {
   "id": "minor",
   "name": "Knights and bishops",
   "tip": "Blockade in front of passed pawns; keep pieces near your king.",
   "method": [
    "Stop passed pawns by blockading the square in front of them: a knight is a good blocker, a bishop stops pawns from far away.",
    "A bishop is strongest on a long open diagonal; a knight needs squares close to the action and is weakest on the edge.",
    "Without pawns, a single minor piece can't win: trade the last pawns when you defend."
   ]
  },
  {
   "id": "mate",
   "name": "Mates",
   "tip": "Drive the king to the edge with all your pieces together, and watch for stalemate.",
   "method": [
    "Push the lone king to the edge with your pieces working together, and bring your own king close.",
    "Take away squares step by step; checks alone rarely help.",
    "Until the mating move, always leave the king a square to go to: stalemate is a draw."
   ]
  },
  {
   "id": "rook",
   "name": "Rook endgames",
   "tip": "Activate the rook, cut off the king, and check from far away.",
   "method": [
    "Rooks belong behind passed pawns, yours and your opponent's.",
    "An active rook is often worth more than a pawn: attack, cut off the enemy king, and check from far away.",
    "Know the targets: the Lucena position to win, the Philidor defence and checks from the long side to draw."
   ]
  },
  {
   "id": "queen",
   "name": "Queen endgames",
   "tip": "Keep your king sheltered, and look for checks and forks.",
   "method": [
    "Keep your queen central and your king sheltered from checks.",
    "Checks are the defender's main weapon: a perpetual check saves many queen endings.",
    "Against a rook or minor pieces, drive the king to the edge and look for forks and zugzwang."
   ]
  }
 ],
 "any": [
  {
   "id": "P-K",
   "a": "KP",
   "b": "K",
   "fam": "pawn",
   "name": "Pawn against king"
  },
  {
   "id": "PP-K",
   "a": "KPP",
   "b": "K",
   "fam": "pawn",
   "name": "Two pawns against king",
   "hold": false
  },
  {
   "id": "P-P",
   "a": "KP",
   "b": "KP",
   "fam": "pawn",
   "name": "Pawn against pawn",
   "hold": false,
   "at": {
    "win": {
     "me.P": {
      "rank": [
       5,
       6
      ]
     },
     "op.P": {
      "rank": [
       3,
       4
      ],
      "pawn": [
       "me.P",
       "apart",
       2
      ]
     },
     "me.K": {
      "near": [
       "me.P",
       2
      ]
     },
     "op.K": {
      "near": [
       "op.P",
       2
      ]
     }
    }
   }
  },
  {
   "id": "PP-P",
   "a": "KPP",
   "b": "KP",
   "fam": "pawn",
   "name": "Two pawns against one",
   "hold": false
  },
  {
   "id": "PP-PP",
   "a": "KPP",
   "b": "KPP",
   "fam": "pawn",
   "name": "Two pawns each"
  },
  {
   "id": "PPP-PP",
   "a": "KPPP",
   "b": "KPP",
   "fam": "pawn",
   "name": "Three pawns against two",
   "hold": false
  },
  {
   "id": "BB-K",
   "a": "KBB",
   "b": "K",
   "fam": "mate",
   "name": "Two bishops against king",
   "hold": false
  },
  {
   "id": "BN-K",
   "a": "KBN",
   "b": "K",
   "fam": "mate",
   "name": "Bishop and knight against king",
   "hold": false
  },
  {
   "id": "NP-K",
   "a": "KNP",
   "b": "K",
   "fam": "minor",
   "name": "Knight and pawn against king",
   "hold": false
  },
  {
   "id": "BP-K",
   "a": "KBP",
   "b": "K",
   "fam": "minor",
   "name": "Bishop and pawn against king",
   "hold": false
  },
  {
   "id": "P-N",
   "a": "KP",
   "b": "KN",
   "fam": "minor",
   "name": "Pawn against knight"
  },
  {
   "id": "PP-N",
   "a": "KPP",
   "b": "KN",
   "fam": "minor",
   "name": "Two pawns against knight"
  },
  {
   "id": "PP-B",
   "a": "KPP",
   "b": "KB",
   "fam": "minor",
   "name": "Two pawns against bishop"
  },
  {
   "id": "NP-N",
   "a": "KNP",
   "b": "KN",
   "fam": "minor",
   "name": "Knight and pawn against knight"
  },
  {
   "id": "BP-B",
   "a": "KBP",
   "b": "KB",
   "fam": "minor",
   "name": "Bishop and pawn against bishop",
   "win": false
  },
  {
   "id": "BP-N",
   "a": "KBP",
   "b": "KN",
   "fam": "minor",
   "name": "Bishop and pawn against knight"
  },
  {
   "id": "NP-B",
   "a": "KNP",
   "b": "KB",
   "fam": "minor",
   "name": "Knight and pawn against bishop"
  },
  {
   "id": "BPP-B",
   "a": "KBPP",
   "b": "KB",
   "fam": "minor",
   "name": "Bishop and two pawns against bishop",
   "hold": false
  },
  {
   "id": "NPP-N",
   "a": "KNPP",
   "b": "KN",
   "fam": "minor",
   "name": "Knight and two pawns against knight"
  },
  {
   "id": "BB-N",
   "a": "KBB",
   "b": "KN",
   "fam": "minor",
   "name": "Two bishops against knight"
  },
  {
   "id": "R-P",
   "a": "KR",
   "b": "KP",
   "fam": "rook",
   "name": "Rook against pawn",
   "hold": false
  },
  {
   "id": "R-PP",
   "a": "KR",
   "b": "KPP",
   "fam": "rook",
   "name": "Rook against two pawns",
   "hold": false
  },
  {
   "id": "R-PPP",
   "a": "KR",
   "b": "KPPP",
   "fam": "rook",
   "name": "Rook against three pawns",
   "hold": false
  },
  {
   "id": "RP-R",
   "a": "KRP",
   "b": "KR",
   "fam": "rook",
   "name": "Rook and pawn against rook"
  },
  {
   "id": "RPP-R",
   "a": "KRPP",
   "b": "KR",
   "fam": "rook",
   "name": "Rook and two pawns against rook",
   "hold": false
  },
  {
   "id": "RPP-RP",
   "a": "KRPP",
   "b": "KRP",
   "fam": "rook",
   "name": "Rook and two pawns against rook and pawn"
  },
  {
   "id": "R-B",
   "a": "KR",
   "b": "KB",
   "fam": "rook",
   "name": "Rook against bishop"
  },
  {
   "id": "R-N",
   "a": "KR",
   "b": "KN",
   "fam": "rook",
   "name": "Rook against knight",
   "win": false
  },
  {
   "id": "RP-B",
   "a": "KRP",
   "b": "KB",
   "fam": "rook",
   "name": "Rook and pawn against bishop",
   "hold": false
  },
  {
   "id": "RP-N",
   "a": "KRP",
   "b": "KN",
   "fam": "rook",
   "name": "Rook and pawn against knight",
   "hold": false
  },
  {
   "id": "R-BP",
   "a": "KR",
   "b": "KBP",
   "fam": "rook",
   "name": "Rook against bishop and pawn",
   "win": false
  },
  {
   "id": "R-NP",
   "a": "KR",
   "b": "KNP",
   "fam": "rook",
   "name": "Rook against knight and pawn",
   "win": false
  },
  {
   "id": "RB-R",
   "a": "KRB",
   "b": "KR",
   "fam": "rook",
   "name": "Rook and bishop against rook"
  },
  {
   "id": "RN-R",
   "a": "KRN",
   "b": "KR",
   "fam": "rook",
   "name": "Rook and knight against rook",
   "win": false
  },
  {
   "id": "Q-P",
   "a": "KQ",
   "b": "KP",
   "fam": "queen",
   "name": "Queen against pawn",
   "hold": false
  },
  {
   "id": "Q-PP",
   "a": "KQ",
   "b": "KPP",
   "fam": "queen",
   "name": "Queen against two pawns",
   "hold": false
  },
  {
   "id": "Q-R",
   "a": "KQ",
   "b": "KR",
   "fam": "queen",
   "name": "Queen against rook",
   "hold": false
  },
  {
   "id": "Q-RP",
   "a": "KQ",
   "b": "KRP",
   "fam": "queen",
   "name": "Queen against rook and pawn",
   "hold": false
  },
  {
   "id": "QP-Q",
   "a": "KQP",
   "b": "KQ",
   "fam": "queen",
   "name": "Queen and pawn against queen"
  },
  {
   "id": "Q-BB",
   "a": "KQ",
   "b": "KBB",
   "fam": "queen",
   "name": "Queen against two bishops",
   "hold": false
  },
  {
   "id": "Q-BN",
   "a": "KQ",
   "b": "KBN",
   "fam": "queen",
   "name": "Queen against bishop and knight",
   "hold": false
  },
  {
   "id": "Q-NN",
   "a": "KQ",
   "b": "KNN",
   "fam": "queen",
   "name": "Queen against two knights",
   "hold": false
  },
  {
   "id": "Q-RB",
   "a": "KQ",
   "b": "KRB",
   "fam": "queen",
   "name": "Queen against rook and bishop"
  },
  {
   "id": "Q-RN",
   "a": "KQ",
   "b": "KRN",
   "fam": "queen",
   "name": "Queen against rook and knight"
  }
 ]
};
