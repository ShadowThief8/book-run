/*
  Book Run openings
  -----------------
  Each entry is one opening (a "course").
    id     short url-safe name (letters, digits, hyphens)
    name   shown on the card
    side   "white" or "black": the color YOU play
    eco    optional ECO code range
    blurb  optional one-line summary
    lines  every line of the opening, in the order you want to learn them.
           Each line is PGN movetext. Text in {braces} after a move is shown
           as an explanation while you learn that move.
  Lines that share moves are merged into one tree automatically.
  Instead of `lines` you can also give one `pgn` string with (variations).

  theory (optional) powers the Theory section:
    summary    why you play the opening
    ideas      key ideas, each shown on the board: `at` is the moves to reach the
               position, `arrows`/`squares` use Lichess codes (G green, R red,
               Y yellow, B blue), e.g. "Gc4f7" or "Rf7"
    game       a model game. Every commented move is a stop when it auto-plays.
               {#Title} starts a new chapter. [%cal ...] and [%csl ...] inside a
               comment draw arrows and squares, like in a Lichess study.
    takeaways  short bullets shown at the end
*/
window.BOOKRUN_OPENINGS = [
  {
    id: "italian-game",
    name: "Italian Game",
    side: "white",
    eco: "C50-C55",
    sample: true,
    blurb: "A calm, sturdy setup for White: Bc4, c3 and d3, then a slow build with a4, Re1, h3 and the Nbd2-f1-g3 knight route.",
    theory: {
      summary: "The Italian is a slow squeeze. You develop fast, build a small but sturdy center with c3 and d3, castle, and improve every piece before you open the position. Black's f7 square is your long-term target, the d3-d4 break is your main lever, and the knight tour Nbd2-f1-g3 brings a knight to f5, right next to Black's king.",
      ideas: [
        {
          title: "Aim at f7",
          at: "1. e4 e5 2. Nf3 Nc6 3. Bc4",
          arrows: "Yc4f7",
          squares: "Rf7",
          text: "f7 is the weakest square in Black's camp because only the king defends it. Your bishop points at it from move 3. Many Italian tactics, like Ng5 or a sacrifice on f7, come back to this diagonal, so keep the bishop on it (c4, b3 or a2) for as long as you can."
        },
        {
          title: "Build the center slowly",
          at: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3",
          arrows: "Gc3d4,Gd3e4",
          squares: "Yd4",
          text: "d3 keeps e4 safe and c3 prepares d4 for later. Don't rush d4: played too early it gives Black targets. You push it once your pieces are out and your king is safe."
        },
        {
          title: "a4 stops ...b5",
          at: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O a6 7. a4",
          arrows: "Ra4b5,Yc4a2",
          text: "Black would love ...b5 to chase your bishop and grab queenside space. a4 makes that awkward. If Black plays ...b5 anyway, axb5 opens the a-file for your rook, and your bishop still has a safe home on a2."
        },
        {
          title: "The knight tour",
          at: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O a6 7. a4 Ba7 8. Re1 O-O 9. h3",
          arrows: "Gb1d2,Gd2f1,Gf1g3,Yg3f5",
          squares: "Yf5",
          text: "Re1 frees f1, so the queen's knight can travel b1-d2-f1-g3. From g3 it eyes f5, a dream square next to Black's king. h3 takes g4 away from Black's bishop and knight, so nothing disturbs the setup."
        },
        {
          title: "Then break with d4",
          at: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O a6 7. a4 Ba7 8. Re1 O-O 9. h3",
          arrows: "Gd3d4,Ge4e5",
          text: "When everything is in place, d3-d4 opens the center. If Black takes on d4, recapture with the c-pawn and you have two big center pawns. Later, e4-e5 kicks Black's f6 knight away from the king. The model game shows both."
        }
      ],
      game: {
        title: "Model game: the d4 break and the knight on f5",
        note: "A training game built for this lesson and checked with Stockfish. White follows the plan from the key ideas and Black makes a few natural mistakes. Press play and it stops at every key moment.",
        pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O a6 7. a4 Ba7 8. Re1 O-O 9. h3 {#Out of the book} {That's the end of your main line. From here it's about plans, not memorized moves: finish the knight tour, then break with d4. [%cal Gb1d2,Gd2f1,Gf1g3]} 9... h6 10. Nbd2 Re8 11. Nf1 {The knight tour begins. Its target is f5. [%cal Gf1g3,Yg3f5]} 11... Ne7 {Black reroutes this knight to g6, a typical spot where it guards the kingside and the f4 square. [%cal Re7g6]} 12. Ng3 Ng6 13. Qb3 {Queen and bishop line up on f7, so Black must keep defending it. Remember 9.h3? Without it, Black could hit back with ...Ng4 here. [%cal Yb3f7,Yc4f7,Rf6g4] [%csl Rf7,Gh3]} 13... Qd7 14. d4 {#The d4 break} {Every piece is out and the king is safe, so White opens the center, exactly as planned. [%cal Gd4e5]} 14... exd4 {Natural, but this gives up the center. Keeping the tension with ...c6 was better.} 15. cxd4 {Now White has two big pawns side by side. They control the center and threaten to push. [%csl Gd4,Ge4]} 15... c6 16. Bd3 {The bishop steps back before ...d5 can hit it. For now it sits behind the e4 pawn, but once that pawn moves, it points straight at g6 and Black's king. [%cal Yd3g6]} 16... Qc7 17. Qc2 {Queen and bishop now line up on the b1-h7 diagonal. Only White's own e4 pawn is in the way, so next comes e5. [%cal Yc2g6]} 17... a5 18. e5 {The central break. The pawn kicks the knight on f6 and hits d6, and the long diagonal opens toward Black's king. [%cal Re5f6,Re5d6,Yd3g6]} 18... dxe5 19. Bxg6 fxg6 20. Qxg6 {White traded the bishop for the knight and took back the pawn on g6. Black's king has lost its pawn cover, the queen eyes the rook on e8, and the e5 pawn is about to fall. [%cal Rg6e8,Gd4e5] [%csl Rg8]} 20... Qf7 {Black blocks and offers a queen trade to stop the attack.} 21. Qxf7+ Kxf7 22. dxe5 {#Into the endgame} {Queens are off, and White comes out a pawn up, with a strong pawn on e5 that cramps Black. [%csl Ge5]} 22... Nd7 23. Nf5 {The knight tour pays off. This is the knight that left b1 on move 10, and it finally lands on f5. [%cal Yf5d6] [%csl Gf5]} 23... Bc5 24. Bd2 Nf8 25. Nd6+ {A fork: the knight hits the king, the e8 rook, the c8 bishop and b7 all at once. [%cal Rd6f7,Rd6e8,Rd6c8]} 25... Bxd6 26. exd6 {Black had to give up the bishop, and now White has a passed pawn on d6, deep in Black's half. [%csl Gd6]} 26... Be6 27. Ra3 {A rook lift. The rook swings along the third rank toward the center. [%cal Ga3e3]} 27... Rad8 28. Bxa5 Rxd6 {White grabbed a5 and Black won back d6, so White is still a pawn up, with the more active pieces.} 29. Rae3 {Both rooks on the e-file, aimed at the bishop on e6. [%cal Ge3e6]} 29... Rd5 30. Bc3 Red8 31. Kh2 Rb8 32. Nd4 {Now the other knight joins in, hitting e6 and c6. [%cal Rd4e6,Rd4c6]} 32... Re8 33. Rf3+ Kg8 34. Nf5 {A second knight takes over f5. Now g7 and h6 are in its sights. [%cal Rf5g7,Rf5h6]} 34... Rd7 35. Rg3 {White piles up on g7: knight, rook and the bishop on c3 all aim at it. [%cal Rg3g7,Rc3g7] [%csl Rg7]} 35... Ng6 36. h4 Kh7 37. Nxg7 {The pressure cracks g7. The knight forks the e8 rook and e6 bishop, and the c3 bishop backs it up. [%cal Rg7e8,Rg7e6]} 37... Rxg7 38. Bxg7 Nxh4 39. Rge3 Kxg7 40. Rxe6 {#The result} {Count it up: White has won the exchange and is still a pawn ahead. That's a winning endgame. [%csl Ge6]} 40... Rg8 41. Re8 {White offers a rook trade, because every trade makes the extra material count for more. All of this grew out of the opening: the knight tour, the d4 break and the e5 push.}"
      },
      takeaways: [
        "Develop first, castle, then play Re1, h3 and a4 before anything sharp.",
        "Send the queen's knight on the b1-d2-f1-g3 tour and look for f5.",
        "Break with d4 once your pieces are ready. If Black takes, recapture with the c-pawn for two center pawns.",
        "Use e4-e5 to kick Black's f6 knight and open lines toward the king.",
        "Keep an eye on f7 and the a2-g8 diagonal all game long."
      ]
    },
    lines: [
      {
        name: "Giuoco Pianissimo: main line",
        pgn: "1. e4 {Claim the center and open lines for your bishop and queen.} e5 2. Nf3 {Develop with a threat: the e5 pawn is attacked.} Nc6 3. Bc4 {The Italian bishop. It aims straight at f7, the weakest square in Black's camp.} Bc5 {Black copies you and eyes f2.} 4. c3 {Prepares d4 one day and makes room for the bishop to drop back to b3 and c2.} Nf6 5. d3 {The Pianissimo: protect e4 first and build up slowly.} d6 6. O-O {Castle early. The rook heads for e1 next.} a6 7. a4 {Grab queenside space so ...b5 can't chase your bishop around.} Ba7 8. Re1 {Rook behind the e-pawn. This also frees f1 for the knight route Nbd2-f1-g3.} O-O 9. h3 {Take g4 away from Black's bishop and knight. Next up: Nbd2, Nf1 and Ng3.}"
      },
      {
        name: "Pianissimo: early ...d5 break",
        pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 O-O 6. O-O d5 {Black hits the center before you are fully set up.} 7. exd5 {Take. An open e-file suits you once your rook arrives.} Nxd5 8. Re1 {Hit e5 right away. The knight on c6 is now stuck defending it.}"
      },
      {
        name: "Two Knights: quiet 4.d3",
        pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 {The Two Knights Defense. Black counterattacks e4 instead of copying with ...Bc5.} 4. d3 {Calmly protect e4. You skip the wild 4.Ng5 lines and keep your Pianissimo setup.} Be7 5. O-O O-O 6. Re1 d6 7. c3 {Same structure as the main line. Next come Nbd2, Nf1 and Ng3.}"
      },
      {
        name: "Two Knights: 4...Bc5 transposes",
        pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5 5. c3 {The same Giuoco setup, reached by a different move order.} d6 6. O-O {This is the main line position after 6.O-O. Carry on with a4, Re1 and h3.}"
      },
      {
        name: "Trap: Blackburne Shilling Gambit",
        pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 {The Blackburne Shilling Gambit. The e5 pawn looks free, and that is the trap.} 4. Nxd4 {Just trade. Grabbing with 4.Nxe5? runs into 4...Qg5!, hitting g2 and the knight at once.} exd4 5. O-O {Castle and enjoy your lead in development. The d4 pawn becomes a target for c3 later.}"
      }
    ]
  },
  {
    id: "caro-kann",
    name: "Caro-Kann Defense",
    side: "black",
    eco: "B12-B19",
    sample: true,
    blurb: "A rock-solid answer to 1.e4. Challenge the center with ...c6 and ...d5, get your light-squared bishop out early, and dare White to break through.",
    theory: {
      summary: "The Caro-Kann is built on solid ground. You challenge White's center with ...c6 and ...d5, get your light-squared bishop out before ...e6 locks it in, and aim for positions with no weaknesses. White often grabs space and attacks. Stay solid and trade pieces, and your healthier pawn structure starts to count in the endgame.",
      ideas: [
        {
          title: "Hit the center with a protected pawn",
          at: "1. e4 c6 2. d4 d5",
          arrows: "Gc6d5,Rd5e4",
          squares: "Re4",
          text: "...c6 prepares ...d5, so when you attack e4 your d5 pawn is already protected. Unlike the French Defense, your light-squared bishop isn't stuck behind your pawns yet."
        },
        {
          title: "Bishop out first",
          at: "1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5",
          arrows: "Gc8f5,Ye7e6",
          text: "Develop the light-squared bishop before you play ...e6. Then ...e6 closes the door behind it, and you get a rock-solid pawn chain without a bad bishop."
        },
        {
          title: "Don't let h4-h5 trap the bishop",
          at: "1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7",
          arrows: "Rh4h5,Gg6h7",
          squares: "Rh5",
          text: "White's h-pawn tries to trap your bishop. ...h6 gives it the h7 square. Later on, that h5 pawn can become a weakness for White, because it's far from home and hard to defend."
        },
        {
          title: "Trade, then break",
          at: "1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bd2 Ngf6",
          arrows: "Gc6c5,Gd8d5,Ya7a5",
          text: "Your plans: trade pieces to take the sting out of White's attack, put your queen on d5 when it's safe, and break with ...c5 or push your queenside pawns. Every trade brings you closer to an endgame where your structure is better."
        }
      ],
      game: {
        title: "Model game: trade queens, then squeeze",
        note: "A training game built for this lesson and checked with Stockfish. Black follows the plan from the key ideas and White makes a few natural mistakes. Press play and it stops at every key moment.",
        pgn: "1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 11. Bd2 Ngf6 {#Out of the book} {That's the end of your main line. From here it's about plans: trade pieces, then use your better structure. [%cal Gc6c5,Gd8d5]} 12. O-O-O {White castles long and dreams of a kingside attack.} 12... Be7 13. Kb1 O-O 14. Ne4 Nxe4 {Trade pieces. Each trade takes some sting out of White's attack.} 15. Qxe4 Nf6 16. Qe2 Qd5 {The queen lands on d5, eyes a2 and gets ready to trade on e4. [%cal Gd5a2,Yd5e4]} 17. Ne5 Qe4 {Offering a queen trade. Without queens White's attacking chances disappear, and the long-term weaknesses start to matter. [%cal Ye4e2]} 18. Qxe4 Nxe4 19. Be3 {#Into the endgame} {The position is about equal, but it's easier to play as Black: no weaknesses, while White's h5 pawn is a long-term target. Remember 8.h5? This is where it starts to hurt. [%csl Rh5]} 19... a5 {The queenside pawns march to create weaknesses near White's king. [%cal Ga5a3]} 20. c4 a4 21. Kc2 Rfd8 {Pressure on d4. [%cal Rd8d4]} 22. g4 {White props up the h5 pawn, but every pawn move leaves holes behind.} 22... Nd6 23. f3 b5 {Hitting c4. Black's queenside pawns roll forward. [%cal Gb5c4]} 24. c5 {This gains space but hands Black the c4 square. [%csl Gc4]} 24... Nc4 25. Nxc4 bxc4 26. Rb1 Bf6 27. Kc3 a3 {The a-pawn reaches a3 and eyes b2. White can't untangle without leaving pawns loose. [%cal Ra3b2]} 28. b3 cxb3 29. Rxb3 Ra5 {Hitting the c5 pawn. [%cal Ra5c5]} 30. Kd3 Bxd4 {A small tactic. After Bxd4, ...Ra4 hits the bishop twice, together with the d8 rook. [%cal Ya5a4]} 31. Bxd4 Ra4 32. Ke3 Raxd4 {Black gets the piece back and wins the d4 pawn, White's last center pawn.} 33. Rxa3 {White wins back a pawn, so material is level. But Black's rooks are far more active, and White's pawns on c5, f3, g4 and h5 are all loose. [%csl Rc5,Rf3,Rg4,Rh5]} 33... f5 {Opening the kingside to get at those loose pawns. [%cal Gf5g4]} 34. gxf5 exf5 35. Kf2 f4 {The pawn on f4 fixes f3 as a target and keeps White's king boxed in. [%cal Rf4f3]} 36. Re1 Rc4 37. Re7 Rd2+ 38. Ke1 Rh2 {The rook heads for h5. [%cal Rh2h5]} 39. Re2 Rxh5 {#The weakness falls} {There it is: the pawn White pushed to h5 back on move 8 finally drops. [%csl Gh5]} 40. Ra8+ Kh7 41. a4 Rcxc5 {And c5 falls too. Black is two pawns up.} 42. Rf8 Rc4 43. a5 Rxa5 {Three pawns up now.} 44. Rf7 h5 45. Kf2 Kg6 46. Rf8 Ra3 47. Kg2 Kg5 48. Rh8 Kh4 49. Rhe8 g5 {#The result} {Black is three pawns up with an active king, and the kingside pawns will roll forward. A winning endgame, built on the Caro-Kann's solid structure and patient trades.}"
      },
      takeaways: [
        "Get the light-squared bishop out before ...e6.",
        "Answer h4-h5 with ...h6 and ...Bh7, then treat the h5 pawn as a future target.",
        "Trade pieces when White wants to attack. ...Qd5 and ...Qe4 is a common way to trade queens.",
        "In the endgame, push your queenside pawns to create weaknesses, and use breaks like ...f5 to reach loose pawns.",
        "Be patient: your structure usually gets better as pieces come off."
      ]
    },
    lines: [
      {
        name: "Classical: main line",
        pgn: "1. e4 c6 {The Caro-Kann. Prepare ...d5 so you can challenge e4 with a protected pawn.} 2. d4 d5 {Strike the center. Now e4 is under fire.} 3. Nc3 dxe4 {Take, then develop your light-squared bishop before ...e6 locks it in.} 4. Nxe4 Bf5 {The Classical. The bishop gets outside the pawn chain.} 5. Ng3 {White gains time by hitting the bishop.} Bg6 {Keep the bishop on the same diagonal.} 6. h4 {White threatens h5 to trap the bishop.} h6 {Give the bishop an escape square on h7.} 7. Nf3 Nd7 {Stops Ne5, which would hit your bishop, and prepares ...Ngf6.} 8. h5 Bh7 {The only square. The bishop stays on the long diagonal.} 9. Bd3 {White offers to trade the light-squared bishops.} Bxd3 {Take it. White's best attacking piece leaves the board.} 10. Qxd3 e6 {Solid as a rock. Next come ...Ngf6, ...Be7 and castling.} 11. Bd2 Ngf6 {Develop and get ready to castle. White usually castles long here.}"
      },
      {
        name: "Advance: ...Bf5 and ...c5",
        pgn: "1. e4 c6 2. d4 d5 3. e5 {The Advance. White grabs space and locks the center.} Bf5 {Get the bishop out before ...e6 closes the door on it.} 4. Nf3 e6 {Now ...e6 is safe because the bishop is already outside the chain.} 5. Be2 c5 {Hit the base of White's pawn chain on d4. The ...c5 break is your plan in every Advance line.}"
      },
      {
        name: "Exchange: Bd3 and Bf4",
        pgn: "1. e4 c6 2. d4 d5 3. exd5 {The Exchange. Symmetrical, but you get the half-open c-file.} cxd5 {Recapture with the c-pawn.} 4. Bd3 Nc6 {Develop and add pressure on d4.} 5. c3 Nf6 6. Bf4 Bg4 {Activate the bishop before ...e6, and hit the queen.} 7. Qb3 {White attacks b7.} Qd7 {Defend b7. Next come ...e6, ...Bd6 and castling.}"
      },
      {
        name: "Panov-Botvinnik Attack",
        pgn: "1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 {The Panov. White plays for an isolated d-pawn and active pieces.} Nf6 {Pressure d5 and develop.} 5. Nc3 e6 {Solid. You will blockade the d-pawn and pick on it later.} 6. Nf3 Be7 7. cxd5 Nxd5 {Recapture with the knight. On d5 it is a perfect blockader.} 8. Bd3 Nc6 {Add pressure on d4.} 9. O-O O-O {Castle. Then aim your pieces at d4 and trade off White's attackers.}"
      },
      {
        name: "Two Knights: ...Bg4 and ...Bxf3",
        pgn: "1. e4 c6 2. Nc3 {The Two Knights. White keeps the d-pawn flexible.} d5 3. Nf3 Bg4 {Pin the knight before White can play d4 in comfort.} 4. h3 Bxf3 {Give up the bishop pair for a rock-solid position.} 5. Qxf3 e6 {Solid and simple. Develop with ...Nf6, ...Nbd7 and ...Be7 or ...Bb4.}"
      }
    ]
  }
];
