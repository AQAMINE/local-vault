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

/** The same for content version 4: one card with a tag, and one card in the trash. */
export const OLD_VAULT_4_PASSWORD = "copper heron reads letters";

export const OLD_VAULT_4_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "QCm9lQJfXaPfjHDKYJcCfw==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "9dzbdFLQKx5Kx2B4",
    tagLength: 128
  },
  ciphertext: "vw0J3dnGBAmGgmir4xdWJuMIgAyeKolaP4jrxGXxyJu+GsKPuVV8PWD7DbYEMK7Q499rQ99LHhqx4BfhkNP8H242O0jWDmIpTW9wNxRF/U65AIw0yF20artYxTaU2MJ7No11zZZ6B0UAe6KO+jdSpID86YaNKPD5z2pxf4ElgCxfkF6SgsDfBXnzV6TboGssGqJjtF6IqWS/R6PyH0hwXMqPjvphN8kRvKxTp/7x8xaQ0lkRql9TUBdtHh83DSPbMOh++a4U9rJjjS9tdfNti9xmDNI1gBcRK+9KN+EhNX/ea6KWuAZlaD5gX5/OPqlmwqpkg6gTZ07zLwG7S+LH+Hc9tpDpuV2STLI8AvTYlsUXoNAwBZnCFDLyuDaLOjXQId4IqK9XRoDFuba0pXtlxrRa5hsfXLQtCif8OybiZ3xWx5/4qqxwUymTQ9b6wqgMIBTrA1BKPVBMjVu5zsd4A9+hxA+yMfo2PoJ+fQsTbL6eLhBxOnPO+vzAQCHKAKcQZTBAX8sEHs0XKBNU7udjR8isPHP6f74Xfrkg/sIqkOQQlVhr1d+n7pQ8J+OCacygzBq6ATKQlxQ5eFHbJt5na9ASVTCIbFWfWd2/pZuNR0Q0eSbEwKwK/cCYcuAL3FaKZhIwk5rNJqsrElkYa+fehZe4LdjYkua4wx4wTQusqAsXN1GQ9jAdMKi9wsiFMawcptPTl4gJ6mlmj8n8ZMeGjrhKykQNkXsq79leSCyMVGRKVjaR3wnhKoGsJzzGrhB5s/PzEXCcoglVYShBuZ87cF7kuBUMOPj+S/VcrnJha+Mr5E0xxFtPzoH22stgFJSzZfkPKJqORIFz70u5qIpx5DEKDXayIh57ajAtJnNOT62nKUE3uiwxYgHCqc2pOuTuxh/AZUHRnAndUA3SHxAReqhCmCQEjwWtXSJB4ykmH0tCk8M3"
});

/** The same for content version 5: one blue card, one note, and one note in the trash. */
export const OLD_VAULT_5_PASSWORD = "amber falcon folds maps";

export const OLD_VAULT_5_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "a6oTw1KU/CWbmiWwZoFshw==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "f1Q9uh4pZiaoRg9j",
    tagLength: 128
  },
  ciphertext: "bRRIZOjUZ66nHlaXBR2RcXzIFGm0YIb01iDS4UBpsg0A/H+IzG3QoeGNP1wF95txdBvlTfmkzNKYdEtVmO3WA3h0q90CRQ4xZ+E97ZLaGgNAJcY7t2u1k0DNldznc6w+UoIfVfy7VJ+rp/s6bld6DjTq8RkE5GC39KHr3Uey1is72ddY4TIkNjeRsG8Lyre7GJvvhbROysHaR0Kxw5l6X8WsjhJ6nwbppBGVzWxtU8PF5BPE24gMwhIVGMv06AUzBcHG1sW8mKHv1RLN6Xuom+OVqzYd4ojED/VgkRXPOxJmw//rWMc7aEPWbgu1FNkuzoNINXj4nMh/2B4gM50VXwrMI3EElgdfq5JZlDuk4cuwXQSYIRvGNY/b4rXhvX4JBC7JtrP1s6lQUQgxmDPXKZClejt+qqzFT2kpvok2/Y6kswebbwKABd/45D+uCFHVEciy5iE7VtbvA9X9WR3saCxLhHVbd5hSWKfwP/Gw+YU6fwjb/usuSL2urURag0JdfkZ1QVftMMbxzeiH/TaDTBbkeyczFYs/4HhkewiwSo0mf/h8x2sB9pQm6VkXcP+UjwXt1JvUgFUCxA8VuXFkiBsej9nylEcUkbf1Q9HpsqzSgj/J/eAmyZJxHAIVVH5UjsJbv0P9Jm1zExjBWAFMjcz0DRSfhFl7rNGfz/il/HqkPIieXcg+XVh5D+Op6NmGD9bZjl5rA28oei7/aAa5rP9iZBmQCLWuqo6EDgqJLi7znzYL8FGRWKhXUuhUsZY9D91voguJ5puzoGmytev0ittzMnaHdOzMkueqCQoCDigeemhSLrU2rGJxqrymA9aaW9J+DusOO4waq5aq5dSOiudHs4ofXjTZEJKux1CYV/ivZr0KUb7l8Kd3DyA0n+a47+3OTRGfL62nMOCURs4cq9GuA6UeQNDWitfNRapQ5L8T+xXaT01B5HodBRrbAR5OIxPc5mspY8siytwGFQ7wlRzsc9uc4ORDmQm1jYPGQiZlNVA3OO8T9ebjEMkG69da2e5PsbrqEzIEsI1sKjnKsbqJwOAFjgIZMqLtQzNMfidkdUyQbwZWXSkNp//L37bcveKjBjgK5qQ6"
});

/** The same for content version 6: one blue card, one gold note, and one card in the trash. */
export const OLD_VAULT_6_PASSWORD = "quiet walrus paints doors";

export const OLD_VAULT_6_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "28T+cYmXCD3KissgDeuM1A==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "8V29VC4nBlgOCcaG",
    tagLength: 128
  },
  ciphertext: "L4P7CkTOay7BVphvuJyP5GcIWHCemUHMNC/sq+wJj8rjA8eZX2yTNIozdUXGBqDdatXEQyv1vJps0ZL0pX7chhZZ+HUvT+STrZqWo4Y4ZHrG+j6o9nXvN1w3heJbYKC8Wbhh0ocWJOO9jzhYzoYnQ1NFWG4Yb3q8A9uc6XmJ9XcmA7qhKRfEpPp7Fax7iaM+kqdLlJ2VEaq/T18XMJZYzGHLkDuH+HWQD3aOQcZl22IIi1cGTloXSDkadd/14Vt7F11sip4rJU6tCzcNlzzSEJUBisrVeuWxIHcD0+JZ4mHC2dc+pPXcMvk2cGPxgQzTxZdIYD+8F3e99us3A+JxbpuA3lbnLjpM8XZtFGsNWt+Bqu5Wqxz4E38gRd9sNvFhgDKGLhYMiLWU/ZFOTbcNMy3pHSNR8Sg3FwbpQadizI3npHlfJhms+MBFQIx23NWUaCUbEJ7S164800NEK3Z7HgQ8w+EXj6qrdb1k2EXz7LqcXzE8WXDMZvrsPdDFiIzeEs36nAzfRmirdr/b4AIwy34UXuSaJ+SbcKcDvXRdV6RvsUCsc1LA+k+S3c7TocUoCRUPyENUwdChAgJEBiko5ivBGKBwNBXBIUe9cLMshPpAfKupALaNZr+hdBw24xHTbTNbWjUxa+unNnw+YDKMEFZYt4rjdQ3y8I4bBxBcw2584BTO1WF1G7SFspd9fvr+3+5+kDXCDCixiCY+B28Wgqd1SB6laETm/FoHfrwkYB3BXzmG1kBI+V/3CQnYdyXUjEiQIN386DPRKv9nGXS9TSY/oFgC/Os2NXX8kWMGBWBTXWG0KYbxIe5Jv8u/bvGETzdodsQpWPhhNnjA3okPxNiqmyaUgXZM+bOyF0irNuA5UKIFCdM3uMJ8QaAFjKS2DxPvHvFq67OkAYrascu4SYDRZ39nLzuCrDiBz19aKjdQHynTHkIG7WSEcFH3cinY30TjuBpEfk0Vxj9k4dAhU8quLhnkf7jHjjG9jr/A7gtln+uPooZICeI2EI/sLkDlNW1w8f2AFihEcW+cNLdHTQqWrFcqsrZcPfRF94v29rUIvG234IwzGSpRPxFuX6I8IQdO3jk7fbVap46IVNHcx6fsRV2O8uYgBUd5wUiP8GZAaFVbVOARXy6nNO8lPdCnQFkRvcRLVoR8LM1d5RVR+7YSP7zRdw97pCbhzYYCaYjznSYWbO89ayNfWUcgJQvZNOojNQTQGTEEKg=="
});
