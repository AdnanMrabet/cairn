# cairn

A plaza you cannot pave over. You hand it a tribute, a sentence about who or what should be
remembered, and an Architect that lives inside a GenLayer contract answers with a monument: a form,
a stack of tiers, the stone it is cut from, the thing that crowns it, a carved line, and a real
height in meters. The browser then raises that monument in three.js, block by block, and it stands
in a dark plaza alongside every monument raised before it.

cairn is not a gallery of pictures. The thing you see turning in the plaza is built live from the
numbers the chain agreed on. The Architect designs; the network settles; WebGL builds.

---

## What the contract decides, and what it does not

There is no server here. The contract is the whole backend: it holds the petitions, runs the
Architect, and keeps the standing plaza. The one quantity that has to be agreed across validators is
a real dimension, the monument **height in meters**, not a verdict, not a rating, not a number out
of a hundred. Everything categorical (the form, the material, the crown, the inscription) is leader
flavor, and the contract pins it to a closed set deterministically after consensus so every node
writes exactly the same monument.

That split is the trick. Validators each re-run the Architect and only have to converge on the
height within a tolerance band (`abs(a - b) <= max(12, 12% of the taller)`). A creative prose
inscription never blocks a build; an out-of-set form never corrupts state. The height is the anchor
because a height is something you can measure and disagree about within reason, which is exactly
what a tolerance is for.

## The build

Form drives the base geometry. Tiers drive how many blocks stack. Material drives the PBR surface.
Crown drives the finial mesh.

    OBELISK   tapered four-sided shaft + pyramidion
    CAIRN     stacked rough rocks, decreasing
    ARCH      twin legs under a spanning beam
    COLUMN    base, fluted shaft, capital
    STELE     a flat upright slab, faintly tapered
    ZIGGURAT  stepped pyramid of shrinking boxes

    GRANITE BASALT MARBLE SANDSTONE BRONZE OBSIDIAN     (material -> color, roughness, metalness)
    NONE FLAME ORB STAR BEACON LAUREL                   (crown -> finial)

## Contract surface

Writes

    petition(tribute_text) -> id      deterministic, opens a monument slot, no AI
    raise_monument(id)                the AI consensus write that designs and seals the monument

Views

    get_monuments(start)              paged, 20 per page, newest first
    get_monument(id)                  a single record
    get_palette()                     the closed sets the Architect builds within
    get_stats()                       { monuments, raised }

Consensus uses a custom leader/validator pair via `gl.vm.run_nondet_unsafe`. The leader designs;
each validator designs independently and agrees only if its height lands inside the tolerance band.
Leader and validator timeouts are treated as non-terminal, the network rotates and retries.

## Frontend

Next.js (App Router, static export) with react-three-fiber and drei for the live monuments,
genlayer-js for every read and write, Framer Motion for the 2D motion. The hero is the live artifact
itself: the selected monument stands and turns under moonlight and torchlight. The gallery is a grid
of small orbitable plinths. While a monument is being raised, the consensus screen assembles it tier
by tier from the leader's peeked draft, then reconciles to the sealed height. The canvas pauses when
the tab is hidden and when the visitor prefers reduced motion.

Art direction: a nocturnal monument plaza. Night-black ground, moonlit stone, torchlight on the
inscriptions. Cardo for display, Mulish for body, JetBrains Mono for figures. No score, anywhere,
ever; the consensus anchor is a height you could measure with a tape.

## Run it

    cd frontend
    npm install
    npm run dev            # http://localhost:3000

    # contract
    genvm-lint lint contracts/contract.py --json
    gltest tests/integration/ -v -s --network studionet

The deployer key is read by name from the root `.env` (`GENLAYER_PRIVATE_KEY_4`) and never committed.
Raising a monument is an AI write on Bradbury and takes a minute or several. Network fees are mostly
refunded after execution; claim test GEN from the faucet if a write reports a fee-reserve shortfall.

## Coordinates

Live plaza: https://adnanmrabet.github.io/cairn/ . Contract and deploy transaction are linked from
the plinth bar and the footer of the live site, on the GenLayer Bradbury explorer. Test GEN: the
GenLayer testnet faucet. Built with the GenLayer create-project, write-contract, genvm-lint, and
integration-tests skills, plus the three.js craft skills for the plaza.
