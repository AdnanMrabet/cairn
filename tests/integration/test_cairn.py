from gltest import get_contract_factory
from gltest.assertions import tx_execution_succeeded

FORMS = {"OBELISK", "CAIRN", "ARCH", "COLUMN", "STELE", "ZIGGURAT"}
MATERIALS = {"GRANITE", "BASALT", "MARBLE", "SANDSTONE", "BRONZE", "OBSIDIAN"}
CROWNS = {"NONE", "FLAME", "ORB", "STAR", "BEACON", "LAUREL"}


def test_cairn_consensus():
    factory = get_contract_factory("Cairn")
    contract = factory.deploy(args=[])  # deployer becomes owner

    # Petition a tribute (deterministic write, no LLM yet).
    tribute = (
        "For the lighthouse keepers who never left their posts through the long "
        "winter storms, so that ships they would never meet came safely home."
    )
    rc_petition = contract.petition(args=[tribute]).transact()
    assert tx_execution_succeeded(rc_petition)

    monuments = contract.get_monuments(args=[0]).call()
    assert len(monuments) == 1
    mid = monuments[0]["id"]
    assert mid == "mon-0"
    assert monuments[0]["status"] == "PETITIONED"
    assert int(monuments[0]["height_m"]) == 0

    # The palette view exposes the closed sets the architect must build within.
    palette = contract.get_palette(args=[]).call()
    assert set(palette["forms"]) == FORMS
    assert set(palette["materials"]) == MATERIALS
    assert set(palette["crowns"]) == CROWNS

    # The AI consensus write: the Architect raises the monument.
    rc_raise = contract.raise_monument(args=[mid]).transact()
    assert tx_execution_succeeded(rc_raise)

    record = contract.get_monument(args=[mid]).call()
    assert record["status"] == "RAISED"

    # Height is the consensus anchor: a real dimension in range.
    height_m = int(record["height_m"])
    assert 3 <= height_m <= 120

    # Categorical fields were coerced to the closed sets deterministically.
    assert record["form"] in FORMS
    assert record["material"] in MATERIALS
    assert record["crown"] in CROWNS

    # Tiers clamped into range; inscription bounded.
    assert 1 <= int(record["tiers"]) <= 7
    assert 0 <= len(record["inscription"]) <= 120

    stats = contract.get_stats(args=[]).call()
    assert int(stats["monuments"]) == 1
    assert int(stats["raised"]) == 1
