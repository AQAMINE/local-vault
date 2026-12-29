/**
 * Written by the version before the password check existed, with the master
 * password "password1234" and made-up data. Never change it: it proves that old files still open.
 */
export const OLD_VAULT_PASSWORD = "password1234";

export const OLD_VAULT_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "r21IiER87mQkDd0LoO9sJA==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "v3RWIGC8UH5LHisp",
    tagLength: 128
  },
  ciphertext: "yYvx6O5zea6asztlF4vkkflM4wKAKxwM7xeDiym9COCxq1xXTXu7YTydvcUuzU8tGeJ2x0oG1T3RAscPsBGbD/TjqslrnY2Vfq/W6xXjXKiIj1DWoVeEz21g1ZZ/UCFwpBaD5SvL/J7jsJM8BdFp5o1PF4uwwoWHwCmBlLIsjaKUald6l0NclQ7dV1zeMlf/NbctMic5TytOtOMPXGR3bsGZsM0V8nH5QokheGznGZIhpjdTYfAZ9uT5X/547sngmUjn44+2E1S6OnQ3TsPd4MMei6GBL6iggkqPzJwfoRbs9f78yG1OHPyVNgVXYmoJ05fiW4jYANdxTUfhh2b+8ZU65a4lezOKe8sfQPYMf2d43x/Sx8wII8+nind7wAPNb+uAgkB1"
});

/** The same for content version 2: one password with an icon, and one card. */
export const OLD_VAULT_2_PASSWORD = "violet tractor hums at dawn";

export const OLD_VAULT_2_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "UvwGgqdR1SOXQvL41lEQRQ==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "un6VbVdV5PL88ZyL",
    tagLength: 128
  },
  ciphertext: "F75WCBZ4FKB66ycelDAuwOzfPCpOcq/2xg8llfyt20mp53NmLYbQoFhLOoxBVoXOCwngqvbKN+Nv+Jp/rtnmY+iIOhxQ5eHcPT9gBKgooBorBwkHv+GqpSu++kNT4LoPtIW6O5bu9Og7EWseWjEPXQJ2TJaxAD2uK1nEWUDTCz6mLmekpHuN1wJJfLPsZn7piAbdDr/EKPlnyrsBhNnGfZUqLKDj6Owp+PrfUNR1OtARAk21Y1QNE6+lPb5pFSFctIYVqqdGGp7oOYsUYdWk17VXiAZY9KcSxQV+OXRLUkr9laFVb/NLWAG+ZMAJXcI31txQNh+r2EJLUEdETF5sDSQU/csnEI5Y00mVDOtzRXpzaktVC4fnJZMFBxwCH2TY8WtXrUpWZ0ZRWEDOyQWrlIM40x16KKjFHb0X50sx9yCK76eoRDgzIR5rHAy01PQbviegxiPXTekg0mEbgeYbEABbxerz7Ro857jNmKnVhaA4mdCkaLOehKPtyF/YZ0raQj2gT580u/NiIXKaiOzrqJiEH8eCEhMiLWLTZWdqoF87TJkCM62ZEVtorsL93BRwV9t17bBDyc7tLrmcycsKKeUCFu3tfQYfT44jczdDzE/SyBYzzyYG7O/03wgJRR0nNRPAjaLoWLEOfLUJn9gjDdMYq+SJDX7XZdlTLfaW+CcfbdvZH1Y9fkSTLlXRDvP8a1/rnyhkCxjW"
});

/**
 * The same for content version 3: one password with an old one in its history,
 * one password in the trash, and one card.
 */
export const OLD_VAULT_3_PASSWORD = "silver otter paints maps";

export const OLD_VAULT_3_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "Zwtyfh1C7R0vV4hOtvUwmw==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "VJOLHhAHSxU7nDMc",
    tagLength: 128
  },
  ciphertext: "oydDv2v2OE6a4Sckq/MZB8FZFNbLkMNHYUExzzHpcZOgcmal1sbG28qfHUBF/fmQWs7/Zbml6HGalRVXLqEBpELa7s1YHmaf/qgqLJbro2k16Y5npuvgqABbxxlKuFYmh143aYiSQzLdXAnZ7sYYQAY43QU0hKzBesfAOHu4aQBA+ik8rseNNpzX55Tjsh9q53qwOi3jfnsBrrO5b4qbMMuOnF4cnCdSrv6PMNIo4gL0aMrMw+KdyzPVFIS0smjUW833YBr2yiQufqWnH03ocuAWt9hEUxosXt6/mGJvE++10uGMOlFg2Z1QO9tcFX9FcGzPyDsHT209tSFK8ZUeaYK6ONcOOsH1W/H8BWUGLcg9zavsQOXifIK1udmWaEAoUlTQ9VLMV2oA0Hgpzv5D/8awQb4eWETPYLkv2rX5GDlABvhHjOJ5pR2XbngRBWsfbx9d3ou0r7+DRRdZG7Q4A2iVTnv4tVw6vCikfmODf8djdJwLXgOmW0R08XC8MaOOjTgUro5ujaxSMRGJWDAHDzLPAwD7DI/I/Xh6t23tKSIWppcACyplomKlkI76wlN0ipOa+xhmCJr++x5/KqDkI17dvH6n8qXZxmEgIb1ImkPENjzxKB7WGlBZKz47K11tC/4XTMTNYicrAsltbvpenA5mcRIDeS0Q+mDf8NMLr02ycUI/8qA9tn9+8OJsj+xIHAteR3EYEliaVxexlVh5kLD/SKp5fdy8LGwDZt2Zpk55Wa1gObNTdOMuoyWB1K50Eil22F5piVv4/au8zlPqXi/oNSmTtQoRkow1CqdTjepgkXzhGopYtBQ2chmAWKmCAzN1m7HvSIc8enD/kWFT9I+4ZwBk5fzc+Ny7yGklkBtqoP4peMrd3Wgl2qBNC8VwGVW8k5rvFkGv6tHvMoO3EdG3l3MysZaZqJCe8qfbVDioE9hkBNlO2n0Fy5KMDr5xtM88cvcIPD5tmTuveLHrGYfhvnZSrniGVSTA8ZOE82FKJEyfh5A1uqJx1wiuHzWYnWpru+mRHRNrxx7EDEEwl3QQGah5nUYcEF54szLFJVFpQc4coqj7KXeeFyxyzuT0vgd7FXyoeG5FvGAKULorpAfT4ge1hg/3bJm09tAHJk80nUfCxMFYpL3wvKzM2OVZLrFYGl6FJkC2AMvrstkodRo6aZvvfkOmqMU9nrCHc0pXSY3iBpLyfM8KMVLSCNRKU6o1DmppqN8wmSIGTBmXDQ4wMfPCcVrZQE9nIjxAkrwbSofG4w/CFP0s1nyB0YSFB74xQXycWKDAwnFnWPbowc1nwwtY7SMOtWRNZ+QMlHSR1Io31Xqaco1ti1CCH2DluXer4NciEgOK3gjCMy/aFYyoEqLwjMLh96fVMNrEbsh9aTME3pZGqLIdSiUkI1cFlZbyTJwLWtnrp0SeGYeJshvCutBhfFZx1gkqhHBDUWjL8OIZwp2ktpW/27E="
});
